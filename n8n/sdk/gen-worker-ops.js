// Generates raw n8n update operations for the KB Ingest Worker from kb-ingest-worker.js definitions.
const fs = require('fs')
const src = fs.readFileSync(__dirname + '/kb-ingest-worker.js', 'utf8').replace(/^import .*\n/, '').replace('export default', 'module.exports=')
const nodes = []
const chain = { add() { return this }, to() { return this }, onTrue() { return this }, onFalse() { return this }, onCase() { return this } }
const mk = (x) => { nodes.push(x); return Object.assign({}, x, chain) }
const expr = (s) => '=' + s
new Function('workflow', 'node', 'trigger', 'ifElse', 'switchCase', 'expr', 'module', src)(() => chain, mk, mk, (x) => mk({ type: 'n8n-nodes-base.if', ...x }), (x) => mk({ type: 'n8n-nodes-base.switch', ...x }), expr, {})
const pos = {}
const ops = []
let x = 0
for (const n of nodes) {
  if (n.config.name === 'Start') continue
  const c = n.config
  const type = n.type
  const credentials = c.credentials ? Object.fromEntries(Object.entries(c.credentials).map(([k, v]) => [k, v])) : undefined
  ops.push({ type: 'addNode', node: Object.assign({ name: c.name, type, typeVersion: n.version, parameters: c.parameters, position: [260 + (x % 8) * 240, 200 + Math.floor(x / 8) * 220] }, credentials ? { credentials } : {}) })
  x++
  const s = {}
  for (const k of ['executeOnce', 'alwaysOutputData', 'onError', 'retryOnFail', 'maxTries', 'waitBetweenTries']) if (c[k] !== undefined) s[k] = c[k]
  if (Object.keys(s).length) ops.push({ type: 'setNodeSettings', nodeName: c.name, settings: s })
}
const link = (source, target, sourceIndex) => ops.push(Object.assign({ type: 'addConnection', source, target }, sourceIndex ? { sourceIndex } : {}))
const chainOf = (...names) => names.slice(1).forEach((n, i) => link(names[i], n))
chainOf('Start', 'Load Document', 'Set Reading', 'Pick Route', 'Route By Source')
chainOf('Download PDF', 'Extract PDF Text', 'PDF Text', 'Clean And Chunk')
chainOf('Download Text File', 'Plain Text', 'Clean And Chunk')
chainOf('Fetch Page', 'HTML To Text', 'Clean And Chunk')
chainOf('Text Content', 'Clean And Chunk')
chainOf('Load Pages', 'Discover Pages', 'Is Refresh?')
chainOf('Parent Learning', 'Add New Pages', 'Refresh Existing Pages')
chainOf('Save Discovered Pages', 'Log Discovery')
link('Route By Source', 'Download PDF', 0); link('Route By Source', 'Download Text File', 1); link('Route By Source', 'Fetch Page', 2); link('Route By Source', 'Load Pages', 3); link('Route By Source', 'Text Content', 4)
link('Is Refresh?', 'Parent Learning', 0); link('Is Refresh?', 'Save Discovered Pages', 1)
chainOf('Clean And Chunk', 'Unchanged?')
link('Unchanged?', 'Mark Unchanged', 0); link('Unchanged?', 'Set Learning', 1)
chainOf('Mark Unchanged', 'Log No Changes')
chainOf('Set Learning', 'Make Batches', 'Embed Chunks', 'Delete Old Facts', 'Build Rows', 'Save Facts', 'Classify', 'Find Duplicate', 'Finalize', 'Save Result', 'Log Spend', 'Log Learned')
fs.writeFileSync(process.argv[2] || __dirname + '/worker-ops.json', JSON.stringify(ops))
console.log(ops.length, 'ops', nodes.length, 'nodes')
