import { workflow, node, trigger, ifElse, switchCase, expr } from '@n8n/workflow-sdk';

const SB = 'https://utwxoyuqlsjaocuakyme.supabase.co/rest/v1';
const SBCRED = { id: 'GZVw8jq79TGAgXxg', name: 'Supabase account' };
const GCRED = { id: '7MySMwB2c4OqxOPi', name: 'Google Gemini(PaLM) Api account' };
const ORCRED = { id: 'lnvTLywBPcKNj90L', name: 'OpenRouter account' };
const DOC = '$("Load Document").first().json';

const sb = (name, method, path, body, extra) =>
  node({
    type: 'n8n-nodes-base.httpRequest',
    version: 4.3,
    config: Object.assign({
      name,
      credentials: { supabaseApi: SBCRED },
      parameters: Object.assign({
        method,
        url: expr(SB + path),
        authentication: 'predefinedCredentialType',
        nodeCredentialType: 'supabaseApi',
        sendHeaders: true,
        headerParameters: { parameters: [{ name: 'Prefer', value: 'return=representation' }] },
      }, body ? { sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: expr(body) } : {}),
    }, extra || {}),
    output: [{ id: 'x' }],
  });

const code = (name, jsCode) =>
  node({ type: 'n8n-nodes-base.code', version: 2, config: { name, parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode } }, output: [{ ok: true }] });

const start = trigger({
  type: 'n8n-nodes-base.executeWorkflowTrigger',
  version: 1.1,
  config: { name: 'Start', parameters: { inputSource: 'workflowInputs', workflowInputs: { values: [{ name: 'document_id', type: 'string' }] } } },
  output: [{ document_id: 'x' }],
});

const loadDoc = sb('Load Document', 'GET', '/documents?id=eq.{{ $json.document_id }}&select=*,accounts(name),products(name)', null);
const setReading = sb('Set Reading', 'PATCH', '/documents?id=eq.{{ ' + DOC + '.id }}&select=id', '{{ JSON.stringify({ status: "reading", error: null }) }}');

const pickRoute = code('Pick Route', String.raw`const d = $('Load Document').first().json;
let route = 'text';
if (d.source_type === 'file') {
  if (d.content) route = 'text';
  else if ((d.mime || '').indexOf('pdf') >= 0 || /\.pdf$/i.test(d.title)) route = 'pdf';
  else route = 'plain';
} else if (d.source_type === 'url') route = 'url';
else if (d.source_type === 'crawl' || d.source_type === 'sitemap') route = 'crawl';
return [{ json: { route: route } }];`);

const router = switchCase({
  version: 3.2,
  config: {
    name: 'Route By Source',
    parameters: {
      rules: {
        values: ['pdf', 'plain', 'url', 'crawl', 'text'].map((k) => ({
          outputKey: k,
          conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' }, conditions: [{ leftValue: expr('{{ $json.route }}'), operator: { type: 'string', operation: 'equals' }, rightValue: k }], combinator: 'and' },
        })),
      },
    },
  },
});

const fileUrl = '{{ encodeURI(' + DOC + '.storage_path) }}';
const dlPdf = node({
  type: 'n8n-nodes-base.httpRequest', version: 4.3,
  config: { name: 'Download PDF', credentials: { supabaseApi: SBCRED }, parameters: { method: 'GET', url: expr('https://utwxoyuqlsjaocuakyme.supabase.co/storage/v1/object/knowledge/' + fileUrl), authentication: 'predefinedCredentialType', nodeCredentialType: 'supabaseApi', options: { response: { response: { responseFormat: 'file' } } } } },
  output: [{ ok: true }],
});
const extractPdf = node({ type: 'n8n-nodes-base.extractFromFile', version: 1.2, config: { name: 'Extract PDF Text', parameters: { operation: 'pdf' } }, output: [{ text: 'x', numpages: 1 }] });
const pdfText = code('PDF Text', String.raw`const j = $input.first().json;
const text = String(j.text || '').trim();
const pages = Number(j.numpages || 1);
if ((text.length < 100 && pages > 1) || text.length < 20) throw new Error('KB: This PDF looks scanned (images of text). Please upload a text PDF or paste the text.');
return [{ json: { text: text } }];`);

const dlText = node({
  type: 'n8n-nodes-base.httpRequest', version: 4.3,
  config: { name: 'Download Text File', credentials: { supabaseApi: SBCRED }, parameters: { method: 'GET', url: expr('https://utwxoyuqlsjaocuakyme.supabase.co/storage/v1/object/knowledge/' + fileUrl), authentication: 'predefinedCredentialType', nodeCredentialType: 'supabaseApi', options: { response: { response: { responseFormat: 'text' } } } } },
  output: [{ data: 'x' }],
});
const plainText = code('Plain Text', String.raw`const d = $('Load Document').first().json;
let text = String($input.first().json.data || '');
const isCsv = (d.mime || '').indexOf('csv') >= 0 || /\.csv$/i.test(d.title);
if (isCsv) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(function (c) { return c.trim(); })) rows.push(row); row = []; }
    else cell += ch;
  }
  row.push(cell); if (row.some(function (c) { return c.trim(); })) rows.push(row);
  const head = rows.shift() || [];
  text = rows.map(function (r) { return head.map(function (h, i) { return r[i] && r[i].trim() ? h.trim() + ': ' + r[i].trim() : ''; }).filter(Boolean).join('; '); }).join('\n\n');
}
return [{ json: { text: text.trim() } }];`);

const fetchPage = node({
  type: 'n8n-nodes-base.httpRequest', version: 4.3,
  config: { name: 'Fetch Page', parameters: { method: 'GET', url: expr('{{ ' + DOC + '.source_url }}'), sendHeaders: true, headerParameters: { parameters: [{ name: 'User-Agent', value: 'Mozilla/5.0 (compatible; KnowledgeBot/1.0)' }] }, options: { timeout: 25000, response: { response: { fullResponse: true, neverError: true, responseFormat: 'text' } } } } },
  output: [{ statusCode: 200, body: '<html></html>' }],
});
const htmlText = code('HTML To Text', String.raw`const r = $input.first().json;
const status = Number(r.statusCode || 200);
if (status === 401 || status === 403 || status === 429) throw new Error('KB: This site blocks automated readers, so your agent could not read it.');
if (status >= 400) throw new Error('KB: We could not open this page (error ' + status + '). Check the link.');
const decode = function (s) { return String(s).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(Number(n)); }); };
let html = String(r.body || '');
const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
const title = tm ? decode(tm[1]).replace(/\s+/g, ' ').trim() : '';
html = html.replace(/<(script|style|noscript|nav|header|footer|aside|form|svg|iframe)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<(div|section)[^>]*(id|class)="[^"]*(cookie|consent|gdpr)[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, function (m, l, t) { return '\n\n' + '#'.repeat(Number(l)) + ' ' + t.replace(/<[^>]+>/g, '') + '\n'; })
  .replace(/<li[^>]*>/gi, '\n- ')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<\/(p|div|section|article|tr|ul|ol|table|li)>/gi, '\n')
  .replace(/<[^>]+>/g, ' ');
const text = decode(html).split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).join('\n').trim();
if (text.length < 50) throw new Error('KB: This page has no readable text. It may need JavaScript to load.');
return [{ json: { text: text, title: title } }];`);

const textContent = code('Text Content', String.raw`const d = $('Load Document').first().json;
const qs = (d.questions || []).filter(Boolean);
let text = String(d.content || '').trim();
if (['qa', 'csv', 'gap', 'inbox_reply'].indexOf(d.source_type) >= 0 && text) {
  text = 'Q: ' + d.title + '\n' + (qs.length ? 'Also asked as: ' + qs.join('; ') + '\n' : '') + 'A: ' + text;
}
return [{ json: { text: text } }];`);

/* ---- crawl / sitemap discovery ---- */
const loadChildren = sb('Load Pages', 'GET', '/documents?parent_id=eq.{{ ' + DOC + '.id }}&select=id,source_url,status', null, { alwaysOutputData: true });
const discover = code('Discover Pages', String.raw`const d = $('Load Document').first().json;
const kids = $('Load Pages').all().map(function (i) { return i.json; }).filter(function (k) { return k && k.id; });
const o = d.crawl_options || {};
const max = Math.min(50, Math.max(1, Number(o.max_pages || 25)));
const ua = { 'User-Agent': 'Mozilla/5.0 (compatible; KnowledgeBot/1.0)' };
const get = async (u) => {
  try { const r = await this.helpers.httpRequest({ url: u, method: 'GET', headers: ua, timeout: 20000 }); return typeof r === 'string' ? r : JSON.stringify(r); } catch (e) { return ''; }
};
let start;
try { start = new URL(d.source_url); } catch (e) { throw new Error('KB: That link does not look right.'); }
const host = function (h) { return h.replace(/^www\./, ''); };
const clean = function (u) { try { const x = new URL(u); x.hash = ''; if (x.pathname.length > 1) x.pathname = x.pathname.replace(/\/+$/, ''); return x.toString(); } catch (e) { return null; } };
const skipExt = /\.(pdf|jpe?g|png|gif|webp|svg|zip|mp4|mp3|css|js|xml|ico|docx?|xlsx?)$/i;
let urls = [];
if (d.source_type === 'sitemap') {
  const xml = await get(d.source_url);
  let locs = Array.from(xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)).map(function (m) { return m[1]; });
  const subs = locs.filter(function (l) { return /\.xml(\.gz)?$/i.test(l); }).slice(0, 5);
  if (subs.length) {
    locs = locs.filter(function (l) { return !/\.xml(\.gz)?$/i.test(l); });
    for (const s of subs) { const x = await get(s); locs = locs.concat(Array.from(x.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)).map(function (m) { return m[1]; })); }
  }
  urls = locs;
} else {
  const links = function (html, base) {
    const out = [];
    for (const m of html.matchAll(/<a\s[^>]*href\s*=\s*["']([^"'#]+)[^"']*["']/gi)) {
      try { const u = new URL(m[1], base); if (/^https?:$/.test(u.protocol) && host(u.hostname) === host(start.hostname)) out.push(u.toString()); } catch (e) {}
    }
    return out;
  };
  const first = await get(start.toString());
  urls = [start.toString()].concat(links(first, start.toString()));
  const seen = Array.from(new Set(urls.map(clean).filter(Boolean)));
  for (const u of seen.slice(1, 9)) { urls = urls.concat(links(await get(u), u)); }
}
const glob = function (p) { return new RegExp('^' + String(p).replace(/[.+?^$()|[\]\\{}]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i'); };
const inc = (o.include || []).map(glob), exc = (o.exclude || []).map(glob);
const seen = {}; const found = [];
for (const raw of urls) {
  const u = clean(raw); if (!u || seen[u]) continue; seen[u] = 1;
  const x = new URL(u);
  if (host(x.hostname) !== host(start.hostname) || skipExt.test(x.pathname)) continue;
  if (inc.length && !inc.some(function (r) { return r.test(x.pathname); })) continue;
  if (exc.some(function (r) { return r.test(x.pathname); })) continue;
  const seg = x.pathname.split('/').filter(Boolean).pop();
  const title = seg ? decodeURIComponent(seg).replace(/[-_]+/g, ' ').replace(/\.\w+$/, '').replace(/^./, function (c) { return c.toUpperCase(); }) : x.hostname;
  found.push({ url: u, title: title });
  if (found.length >= max) break;
}
if (!found.length) throw new Error('KB: We could not find any pages to read on that site.');
const known = {}; kids.forEach(function (k) { if (k.source_url) known[clean(k.source_url) || k.source_url] = 1; });
const fresh = found.filter(function (f) { return !known[f.url]; });
return [{ json: { refresh: kids.length > 0, discovered: found, fresh: fresh } }];`);

const isRefresh = ifElse({
  version: 2.2,
  config: { name: 'Is Refresh?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' }, conditions: [{ leftValue: expr('{{ $json.refresh }}'), operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' } } },
});

const saveDiscovered = sb('Save Discovered Pages', 'PATCH', '/documents?id=eq.{{ ' + DOC + '.id }}&select=id',
  '{{ JSON.stringify({ status: "awaiting_review", error: null, crawl_options: Object.assign({}, ' + DOC + '.crawl_options || {}, { discovered: $json.discovered }) }) }}');
const logDiscovery = sb('Log Discovery', 'POST', '/kb_activity',
  '{{ JSON.stringify({ account_id: ' + DOC + '.account_id, document_id: ' + DOC + '.id, kind: "synced", message: "Found " + $("Discover Pages").first().json.discovered.length + " pages on " + ' + DOC + '.title + ". Choose which to learn." }) }}');

const parentLearning = sb('Parent Learning', 'PATCH', '/documents?id=eq.{{ ' + DOC + '.id }}&select=id', '{{ JSON.stringify({ status: "learning", error: null }) }}');
const insertPages = sb('Add New Pages', 'POST', '/documents',
  '{{ JSON.stringify($("Discover Pages").first().json.fresh.map(function (f) { return { account_id: ' + DOC + '.account_id, product_id: ' + DOC + '.product_id, parent_id: ' + DOC + '.id, source_type: "url", title: f.title, source_url: f.url, linkable: ' + DOC + '.linkable, status: "pending" }; })) }}',
  { alwaysOutputData: true });
const requeue = sb('Refresh Existing Pages', 'PATCH', '/documents?parent_id=eq.{{ ' + DOC + '.id }}&status=in.(indexed,failed)&select=id', '{{ JSON.stringify({ status: "pending", error: null }) }}', { alwaysOutputData: true });

/* ---- shared processing ---- */
const clean = code('Clean And Chunk', String.raw`const d = $('Load Document').first().json;
const inp = $input.first().json;
let text = String(inp.text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const lines = text.split('\n'); const counts = {};
lines.forEach(function (l) { const k = l.trim(); if (k && k.length < 80) counts[k] = (counts[k] || 0) + 1; });
text = lines.filter(function (l) { const k = l.trim(); return !(k && k.length < 80 && counts[k] >= 3 && k[0] !== '#'); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
if (!text) throw new Error('KB: We could not find any text to learn from in this item.');
const hash = (function (s) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16) + '-' + s.length; })(text);
const unchanged = d.content_hash === hash && Number(d.chunk_count) > 0;
const account = (d.accounts && d.accounts.name) || 'Business';
const product = (d.products && d.products.name) || 'General';
const TARGET = 3000, OVER = 450;
const isQa = ['qa', 'csv', 'gap', 'inbox_reply'].indexOf(d.source_type) >= 0;
let pieces = [];
if (isQa && text.length <= 6000) {
  pieces = [{ heading: d.title, body: text }];
} else {
  const sections = []; let heading = d.title; let buf = [];
  text.split('\n').forEach(function (line) {
    const m = line.match(/^#{1,4}\s+(.*)/);
    if (m) { if (buf.join('').trim()) sections.push({ heading: heading, text: buf.join('\n').trim() }); heading = m[1].trim() || heading; buf = [line]; } else buf.push(line);
  });
  if (buf.join('').trim()) sections.push({ heading: heading, text: buf.join('\n').trim() });
  sections.forEach(function (s) {
    let cur = '';
    const flush = function () { if (cur.trim()) pieces.push({ heading: s.heading, body: cur.trim() }); cur = ''; };
    s.text.split(/\n{2,}/).forEach(function (p0) {
      let p = p0;
      while (p.length > TARGET * 1.4) {
        let cut = p.lastIndexOf('. ', TARGET); if (cut < TARGET * 0.5) cut = p.lastIndexOf(' ', TARGET); if (cut <= 0) cut = TARGET;
        flush(); pieces.push({ heading: s.heading, body: p.slice(0, cut + 1).trim() }); p = p.slice(cut + 1).trim();
      }
      if (cur && cur.length + p.length + 2 > TARGET) flush();
      cur = cur ? cur + '\n\n' + p : p;
    });
    flush();
  });
  const merged = [];
  pieces.forEach(function (c) { const prev = merged[merged.length - 1]; if (prev && prev.body.length + c.body.length + 2 <= TARGET) prev.body += '\n\n' + c.body; else merged.push({ heading: c.heading, body: c.body }); });
  pieces = merged;
}
const chunks = pieces.map(function (c, i) {
  let lead = '';
  if (!isQa && i > 0) { const tail = pieces[i - 1].body.slice(-OVER); const sp = tail.indexOf(' '); lead = tail.slice(sp > 0 ? sp + 1 : 0) + '\n\n'; }
  return { index: i, content: 'Business: ' + account + ' | Product: ' + product + ' | Source: ' + d.title + ' | Section: ' + c.heading + '\n\n' + lead + c.body };
});
return [{ json: { unchanged: unchanged, hash: hash, chars: text.length, pageTitle: inp.title || '', sample: text.slice(0, 6000), chunks: chunks } }];`);

const unchangedIf = ifElse({
  version: 2.2,
  config: { name: 'Unchanged?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' }, conditions: [{ leftValue: expr('{{ $json.unchanged }}'), operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' } } },
});
const markUnchanged = sb('Mark Unchanged', 'PATCH', '/documents?id=eq.{{ ' + DOC + '.id }}&select=id',
  '{{ JSON.stringify({ status: "indexed", error: null, last_synced_at: new Date().toISOString() }) }}');
const logUnchanged = sb('Log No Changes', 'POST', '/kb_activity',
  '{{ JSON.stringify(' + DOC + '.parent_id ? [] : [{ account_id: ' + DOC + '.account_id, document_id: ' + DOC + '.id, kind: "synced", message: "No changes on " + ' + DOC + '.title }]) }}');

const setLearning = sb('Set Learning', 'PATCH', '/documents?id=eq.{{ ' + DOC + '.id }}&select=id', '{{ JSON.stringify({ status: "learning" }) }}');
const makeBatches = code('Make Batches', String.raw`const chunks = $('Clean And Chunk').first().json.chunks;
const out = [];
for (let i = 0; i < chunks.length; i += 50) out.push({ json: { texts: chunks.slice(i, i + 50).map(function (c) { return c.content; }) } });
return out;`);
const embed = node({
  type: 'n8n-nodes-base.httpRequest', version: 4.3,
  config: {
    name: 'Embed Chunks', retryOnFail: true, maxTries: 4, waitBetweenTries: 4000,
    credentials: { googlePalmApi: GCRED },
    parameters: {
      method: 'POST', url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:batchEmbedContents',
      authentication: 'predefinedCredentialType', nodeCredentialType: 'googlePalmApi',
      sendBody: true, contentType: 'json', specifyBody: 'json',
      jsonBody: expr('{{ JSON.stringify({ requests: $json.texts.map(function (t) { return { model: "models/gemini-embedding-001", content: { parts: [{ text: t }] }, taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: 1536 }; }) }) }}'),
    },
  },
  output: [{ embeddings: [{ values: [0.1] }] }],
});
const deleteOld = sb('Delete Old Facts', 'DELETE', '/kb_chunks?document_id=eq.{{ ' + DOC + '.id }}&select=id', null, { executeOnce: true, alwaysOutputData: true });
const buildRows = code('Build Rows', String.raw`const d = $('Load Document').first().json;
const chunks = $('Clean And Chunk').first().json.chunks;
const embs = [];
$('Embed Chunks').all().forEach(function (it) { (it.json.embeddings || []).forEach(function (e) { embs.push(e.values); }); });
if (embs.length !== chunks.length) throw new Error('KB: The AI provider returned an unexpected result. Please try again.');
const rows = chunks.map(function (c, i) { return { account_id: d.account_id, product_id: d.product_id, document_id: d.id, content: c.content, chunk_index: c.index, embedding: JSON.stringify(embs[i]) }; });
const out = [];
for (let i = 0; i < rows.length; i += 50) out.push({ json: { rows: rows.slice(i, i + 50) } });
return out;`);
const insertChunks = sb('Save Facts', 'POST', '/kb_chunks', '{{ JSON.stringify($json.rows) }}', {
  alwaysOutputData: true,
});
// minimal return keeps the large embedding rows out of the response
insertChunks.config.parameters.headerParameters = { parameters: [{ name: 'Prefer', value: 'return=minimal' }] };

const classify = node({
  type: 'n8n-nodes-base.httpRequest', version: 4.3,
  config: {
    name: 'Classify', onError: 'continueRegularOutput', executeOnce: true,
    credentials: { openRouterApi: ORCRED },
    parameters: {
      method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions',
      authentication: 'predefinedCredentialType', nodeCredentialType: 'openRouterApi',
      sendBody: true, contentType: 'json', specifyBody: 'json',
      jsonBody: expr('{{ JSON.stringify({ model: "google/gemini-2.5-flash-lite", temperature: 0, response_format: { type: "json_object" }, messages: [ { role: "system", content: "You label business knowledge for a sales chat agent. Reply with JSON only: {\\"topics\\": [...], \\"warnings\\": [...]}. topics may only contain these keys, and only when the text clearly covers them: about, contact_hours, policies, customer_stories, competitors, pricing, included, audience, how_it_works, faqs, objections. warnings may only contain: mostly_navigation (mostly menus, links or boilerplate), low_sales_value (blog, news, legal or otherwise not useful for selling). Use empty arrays when none apply." }, { role: "user", content: $(\'Clean And Chunk\').first().json.sample } ] }) }}'),
    },
  },
  output: [{ choices: [{ message: { content: '{"topics":[],"warnings":[]}' } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }],
});
const findDup = sb('Find Duplicate', 'GET', '/documents?account_id=eq.{{ ' + DOC + '.account_id }}&content_hash=eq.{{ encodeURIComponent($("Clean And Chunk").first().json.hash) }}&id=neq.{{ ' + DOC + '.id }}&parent_id=is.null&select=id&limit=1', null, { alwaysOutputData: true, onError: 'continueRegularOutput', executeOnce: true });
const finalize = code('Finalize', String.raw`const d = $('Load Document').first().json;
const c = $('Clean And Chunk').first().json;
let cls = {}; let usage = {};
try { const r = $('Classify').first().json; usage = r.usage || {}; const raw = String(r.choices[0].message.content); cls = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } catch (e) { cls = {}; }
const BIZ = ['about', 'contact_hours', 'policies', 'customer_stories', 'competitors'];
const PROD = ['pricing', 'included', 'audience', 'how_it_works', 'faqs', 'objections'];
const allowed = d.product_id ? PROD : BIZ;
const topics = Array.from(new Set((d.topics || []).concat((cls.topics || []).filter(function (t) { return allowed.indexOf(t) >= 0; }))));
const warnings = [];
if (c.chars < 250) warnings.push('too_short');
(cls.warnings || []).forEach(function (w) { if (['mostly_navigation', 'low_sales_value'].indexOf(w) >= 0 && warnings.indexOf(w) < 0) warnings.push(w); });
const dup = $('Find Duplicate').all().map(function (i) { return i.json; }).find(function (x) { return x && x.id; });
if (dup) warnings.push('duplicate_of:' + dup.id);
const patch = { status: 'indexed', chunk_count: c.chunks.length, topics: topics, quality: { warnings: warnings }, last_synced_at: new Date().toISOString(), content_hash: c.hash, error: null };
if (d.source_type === 'url' && !d.parent_id && c.pageTitle && /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(d.title)) patch.title = c.pageTitle.slice(0, 120);
const embTokens = Math.ceil(c.chunks.reduce(function (n, x) { return n + x.content.length; }, 0) / 4);
const tin = Number(usage.prompt_tokens || 0), tout = Number(usage.completion_tokens || 0);
const spend = [{ account_id: d.account_id, kind: 'embedding', provider: 'gemini', tokens_in: embTokens, tokens_out: 0, cost_usd: Math.round(embTokens * 0.15) / 1e6 }];
if (tin || tout) spend.push({ account_id: d.account_id, kind: 'llm', provider: 'openrouter', tokens_in: tin, tokens_out: tout, cost_usd: Math.round(tin * 0.1 + tout * 0.4) / 1e6 });
return [{ json: { patch: patch, spend: spend, message: 'Learned ' + c.chunks.length + ' facts from ' + (patch.title || d.title), child: !!d.parent_id } }];`);
const saveResult = sb('Save Result', 'PATCH', '/documents?id=eq.{{ ' + DOC + '.id }}&select=id', '{{ JSON.stringify($("Finalize").first().json.patch) }}');
const logSpend = sb('Log Spend', 'POST', '/spend_log', '{{ JSON.stringify($("Finalize").first().json.spend) }}');
const logLearned = sb('Log Learned', 'POST', '/kb_activity',
  '{{ JSON.stringify($("Finalize").first().json.child ? [] : [{ account_id: ' + DOC + '.account_id, document_id: ' + DOC + '.id, kind: "learned", message: $("Finalize").first().json.message }]) }}');

export default workflow('kb-ingest-worker', 'KB Ingest Worker')
  .add(start).to(loadDoc).to(setReading).to(pickRoute)
  .to(router
    .onCase(0, dlPdf.to(extractPdf).to(pdfText).to(clean))
    .onCase(1, dlText.to(plainText).to(clean))
    .onCase(2, fetchPage.to(htmlText).to(clean))
    .onCase(3, loadChildren.to(discover).to(isRefresh.onTrue(parentLearning.to(insertPages).to(requeue)).onFalse(saveDiscovered.to(logDiscovery))))
    .onCase(4, textContent.to(clean)))
  .add(clean)
  .to(unchangedIf
    .onTrue(markUnchanged.to(logUnchanged))
    .onFalse(setLearning.to(makeBatches).to(embed).to(deleteOld).to(buildRows).to(insertChunks).to(classify).to(findDup).to(finalize).to(saveResult).to(logSpend).to(logLearned)));
