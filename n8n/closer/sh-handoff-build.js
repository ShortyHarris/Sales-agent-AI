// Shorty Harris side, "Closer hand-off poller v2": turns what the poller read from the Shorty
// Harris database into one hand-off per client for the closer (POST /webhook/closer-sh-handoff).
// Pure function, no I/O: the n8n Code node pastes it in and calls build(). Tested by
// sh-handoff-build.test.mjs (node --test).
//
// Rules
// - A client is "on" only when its Sales agent switch is on AND its Gmail connection is active.
// - Only hot leads created after the switch went on (sales_agent_enabled_at) are handed off, so
//   old leads are never picked up. Clients that are off are still sent (with no leads) so the
//   closer pauses their account.
// - Every lead carries its real outreach thread id, so the closer drafts in the thread the lead
//   answered, in the client's own Gmail.

const BOOKING_ASKS = ['call', 'meeting', 'link'];
const MAX_FACTS = 12;

function clip(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
function byClient(rows) { const m = {}; (rows || []).forEach(function (r) { if (r && r.client_id) m[r.client_id] = r; }); return m; }
function textList(v) {
  if (!v) return [];
  if (typeof v === 'string') return [v];
  if (!Array.isArray(v)) return [];
  return v.map(function (x) { return typeof x === 'string' ? x : (x && (x.name || x.title || x.service || x.description)) || ''; }).filter(Boolean);
}

function profileOf(client, style, icp, enrich, cred) {
  const gmailOk = !!cred && cred.status === 'active' && !!cred.email_address;
  const enabled = client.sales_agent_enabled === true && gmailOk;
  // The link saved in the turn-on dialog wins; the email style's booking link is the fallback.
  const styleLink = style && BOOKING_ASKS.indexOf(String(style.ask_type)) >= 0 ? String(style.ask_value || '').trim() : '';
  const booking = String(client.sales_agent_booking_link || '').trim() || styleLink;
  const valueProps = textList(icp && icp.value_props);
  const facts = [];
  const add = function (f) { f = clip(f, 200); if (f && facts.indexOf(f) < 0 && facts.length < MAX_FACTS) facts.push(f); };
  textList(enrich && enrich.services).forEach(function (s) { add('Service: ' + s); });
  valueProps.forEach(add);
  if (enrich && enrich.summary) add(enrich.summary);
  const offer = clip((style && style.offer) || valueProps[0] || (enrich && enrich.summary) || '', 300);
  return {
    client_id: client.id,
    enabled: enabled,
    mode: client.sales_agent_mode === 'drafts_only' ? 'drafts_only' : 'auto_safe',
    goal: client.sales_agent_goal || 'book_meetings',
    name: clip(client.business_name, 200),
    owner_email: gmailOk ? cred.email_address : (client.contact_email || ''),
    sender_gmail: gmailOk ? cred.email_address : '',
    booking_link: booking,
    product: offer ? { name: clip(client.business_name, 200), offer_line: offer, facts: facts, not_stated: ['Prices', 'Discounts', 'Contracts'] } : null,
  };
}

function leadOf(hl) {
  const p = hl.prospects || {};
  const r = hl.replies || {};
  const m = r.messages || {};
  if (!r.id || !p.email || !m.gmail_thread_id) return null;
  const msgs = [];
  if (m.body) msgs.push({ id: 'out-' + r.message_id, direction: 'out', body: m.body, sent_at: m.sent_at });
  msgs.push({ id: 'in-' + r.id, direction: 'in', body: r.body || hl.ai_summary || '', sent_at: r.received_at });
  return {
    source: 'shorty_harris', source_id: hl.id, contact_email: String(p.email).trim().toLowerCase(),
    contact_name: p.contact_name || null, business_name: p.business_name || null,
    gmail_thread_id: m.gmail_thread_id, trigger_msg_id: 'in-' + r.id, messages: msgs,
  };
}

function build(input) {
  const styles = byClient(input.styles);
  const icps = byClient(input.icps);
  const enrich = byClient(input.enrichment);
  const creds = byClient(input.credentials);
  const seen = input.seen || {};
  const out = [];
  (input.clients || []).forEach(function (c) {
    if (!c || !c.id) return;
    const client = profileOf(c, styles[c.id], icps[c.id], enrich[c.id], creds[c.id]);
    const since = c.sales_agent_enabled_at ? new Date(c.sales_agent_enabled_at).getTime() : Infinity;
    const leads = !client.enabled ? [] : (input.hot_leads || [])
      .filter(function (h) { return h && h.client_id === c.id && !seen[h.id] && new Date(h.created_at).getTime() >= since; })
      .map(leadOf).filter(Boolean);
    out.push({ client: client, hot_leads: leads });
  });
  return out;
}

if (typeof module !== 'undefined') module.exports = { build: build };
