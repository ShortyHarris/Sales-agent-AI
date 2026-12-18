import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { build } = createRequire(import.meta.url)('./sh-handoff-build.js');

const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';
const C = 'cccccccc-0000-4000-8000-000000000003';
const on = '2026-12-18T10:00:00Z';
const lead = (id, client, created, thread = 'thr-' + id) => ({
  id, client_id: client, created_at: created, ai_summary: 'Interested',
  prospects: { business_name: 'Studio ' + id, contact_name: 'Pat', email: 'Pat@Studio.test' },
  replies: { id: 'r-' + id, body: 'Tell me more', received_at: created, message_id: 'm-' + id, messages: { body: 'Hi Pat', sent_at: '2026-12-10T09:00:00Z', subject: 'Quick idea', gmail_thread_id: thread } },
});
const input = () => ({
  clients: [
    { id: A, business_name: 'TUTEL s.r.o.', contact_email: 'info@tutel.test', sales_agent_enabled: true, sales_agent_enabled_at: on },
    { id: B, business_name: 'Off Co', contact_email: 'b@off.test', sales_agent_enabled: false, sales_agent_enabled_at: on },
    { id: C, business_name: 'No Gmail Co', contact_email: 'c@c.test', sales_agent_enabled: true, sales_agent_enabled_at: on },
  ],
  styles: [{ client_id: A, offer: 'Office fit-outs in 6 weeks', ask_type: 'call', ask_value: 'https://cal.com/tutel/15' }],
  icps: [{ client_id: A, value_props: ['Fixed price', 'Design included'] }],
  enrichment: [{ client_id: A, services: [{ name: 'Fit-out' }, 'Renovation'], summary: 'Prague fit-out company.' }],
  credentials: [{ client_id: A, email_address: 'martin@tutel.test', status: 'active' }, { client_id: B, email_address: 'b@off.test', status: 'active' }, { client_id: C, email_address: 'c@c.test', status: 'revoked' }],
  hot_leads: [lead('1', A, '2026-12-18T11:00:00Z'), lead('old', A, '2026-12-17T11:00:00Z'), lead('2', B, '2026-12-18T11:00:00Z'), lead('3', C, '2026-12-18T11:00:00Z'), lead('nothread', A, '2026-12-18T11:05:00Z', null)],
});

test('a switched-on client gets a profile from Shorty Harris data', () => {
  const [a] = build(input());
  assert.equal(a.client.enabled, true);
  assert.equal(a.client.mode, 'auto_safe');
  assert.equal(a.client.owner_email, 'martin@tutel.test');
  assert.equal(a.client.sender_gmail, 'martin@tutel.test');
  assert.equal(a.client.booking_link, 'https://cal.com/tutel/15');
  assert.equal(a.client.product.offer_line, 'Office fit-outs in 6 weeks');
  assert.deepEqual(a.client.product.facts, ['Service: Fit-out', 'Service: Renovation', 'Fixed price', 'Design included', 'Prague fit-out company.']);
});

test('only new leads with a real thread, addressed to the real lead', () => {
  const [a] = build(input());
  assert.deepEqual(a.hot_leads.map((l) => l.source_id), ['1']);
  assert.equal(a.hot_leads[0].contact_email, 'pat@studio.test');
  assert.equal(a.hot_leads[0].gmail_thread_id, 'thr-1');
  assert.deepEqual(a.hot_leads[0].messages.map((m) => m.direction), ['out', 'in']);
});

test('clients that are off, or have no working Gmail, are sent as off with no leads', () => {
  const [, b, c] = build(input());
  assert.equal(b.client.enabled, false); assert.equal(b.hot_leads.length, 0);
  assert.equal(c.client.enabled, false); assert.equal(c.hot_leads.length, 0);
});

test('one client never gets another client\'s leads', () => {
  for (const h of build(input())) for (const l of h.hot_leads) assert.ok(input().hot_leads.find((x) => x.id === l.source_id).client_id === h.client.client_id);
});

test('leads already handed off are skipped', () => {
  const i = input(); i.seen = { '1': true };
  assert.equal(build(i)[0].hot_leads.length, 0);
});

test('an admin-chosen drafts_only mode is passed on', () => {
  const i = input(); i.clients[0].sales_agent_mode = 'drafts_only';
  assert.equal(build(i)[0].client.mode, 'drafts_only');
});

test('no booking link: the profile says so and the closer refuses to create the account', () => {
  const i = input(); i.styles[0].ask_type = 'reply';
  assert.equal(build(i)[0].client.booking_link, '');
});

test('the link and goal saved in the turn-on dialog win over the email style', () => {
  const i = input(); i.clients[0].sales_agent_booking_link = 'https://calendly.com/tutel/30'; i.clients[0].sales_agent_goal = 'book_meetings';
  const c = build(i)[0].client;
  assert.equal(c.booking_link, 'https://calendly.com/tutel/30');
  assert.equal(c.goal, 'book_meetings');
});
