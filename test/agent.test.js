import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTools } from '../js/tools.js';
import { createAgent } from '../js/agent.js';
import { passed, runCase } from '../js/evals.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));
const db = load('orders.json');

for (const c of load('evals.json')) {
  test(`eval: ${c.name}`, () => { const r = runCase(db, c); assert.ok(passed(r), JSON.stringify(r)); });
}
test('start_return refuses to run without confirmation', () => {
  const copy = structuredClone(db);
  const r = createTools(copy).start_return({ order_id: 'OD4481', reason: 'other' });
  assert.equal(r.error, 'confirmation_required');
  assert.equal(copy.orders[0].return, undefined);
});
test('calls do not leak data into each other', () => {
  const a = createAgent(db, { phone: '9000000021' });
  ['Return my shoes, too small', '4481', 'yes'].forEach((x) => a.send(x));
  assert.ok(a.db.orders[0].return);
  assert.equal(db.orders[0].return, undefined);
});
test('spoken digits verify the caller', () => {
  const a = createAgent(db, { phone: '9000000021' });
  a.send('Mera order kahan hai?'); a.send('chaar chaar aath ek');
  assert.equal(a.state.verified, true);
});
test('order data is not revealed before verification', () => {
  const a = createAgent(db, { phone: '9000000021' });
  const r = a.send('Mera order kahan hai?');
  assert.ok(!/shoes|shirt/i.test(r.reply.text));
});
