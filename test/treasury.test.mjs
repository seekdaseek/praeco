import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.PRAECO_DB = join(mkdtempSync(join(tmpdir(), 'praeco-t-')), 't.db');
const { enforce, fallbackPolicy, minOut, askModel, runTreasury, LIMITS } = await import('../src/treasury.mjs');
const { allDecisions } = await import('../src/store.mjs');
const st = (o = {}) => ({ balanceHbar: 1000, swapsToday: 0, lastSwapMs: null, nowMs: Date.now(), ...o });

test('limits: model asks for more than allowed, amount is clamped to the cap', () => {
  const v = enforce({ action: 'swap', amount_hbar: 500 }, st()); assert.equal(v.ok, true); assert.equal(v.amount, LIMITS.maxSwapHbar);
});
test('limits: never dips under the reserve, refuses with a reason', () => {
  const v = enforce({ action: 'swap', amount_hbar: 5 }, st({ balanceHbar: 900.4 })); assert.equal(v.ok, false); assert.match(v.why[0], /minimum/);
});
test('limits: daily cap, cooldown, garbage amounts, hold', () => {
  assert.match(enforce({ action: 'swap', amount_hbar: 2 }, st({ swapsToday: 3 })).why.join(), /daily/);
  assert.match(enforce({ action: 'swap', amount_hbar: 2 }, st({ lastSwapMs: Date.now() - 60e3 })).why.join(), /cooldown/);
  for (const bad of [NaN, -1, 0, 'abc', undefined]) assert.equal(enforce({ action: 'swap', amount_hbar: bad }, st()).ok, false);
  assert.equal(enforce({ action: 'hold' }, st()).ok, false);
});
test('slippage floor: min out is 98% of the quote', () => { assert.equal(minOut('1000000'), 980000n); });
test('fallback policy: swaps half the surplus up to the cap, holds when surplus is small', () => {
  assert.equal(fallbackPolicy(st({ balanceHbar: 904 })).amount_hbar, 2);
  assert.equal(fallbackPolicy(st({ balanceHbar: 1000 })).amount_hbar, 5);
  assert.equal(fallbackPolicy(st({ balanceHbar: 900.5 })).action, 'hold');
});
test('model reply is parsed; non-JSON and bad actions throw', async () => {
  const ok = (text) => async () => ({ ok: true, json: async () => ({ content: [{ text }], usage: { input_tokens: 10, output_tokens: 5 } }) });
  const r = await askModel({}, LIMITS, 'k', ok('Sure {"action":"swap","amount_hbar":3,"reason":"x"}')); assert.equal(r.proposal.amount_hbar, 3);
  await assert.rejects(askModel({}, LIMITS, 'k', ok('no json here')));
  await assert.rejects(askModel({}, LIMITS, 'k', ok('{"action":"yolo"}')));
  await assert.rejects(askModel({}, LIMITS, 'k', async () => ({ ok: false, status: 500 })));
});
test('run: model failure falls back; the decision is sealed and stored; a hostile model amount is clamped', async () => {
  process.env.ANTHROPIC_API_KEY = ''; const sealed = [];
  const deps = { balanceHbar: async () => 1000, quote: async (t) => BigInt(t) * 23n / 100n, swap: async (c, a, tiny) => ({ tx: 'tx@1', status: 'SUCCESS', tiny }), submit: async (t, m) => { sealed.push([t, m]); return { seq: sealed.length }; }, client: {} };
  const d = await runTreasury({ deps }); assert.equal(d.src, 'fallback'); assert.equal(d.act, 'swap'); assert.equal(d.amount_hbar, 5);
  assert.equal(sealed[0][0], 'decisions'); assert.ok(Buffer.byteLength(JSON.stringify(sealed[0][1])) < 1000); assert.equal(allDecisions().length, 1);
  // second run: cooldown must refuse (state comes from the stored decision)
  const d2 = await runTreasury({ deps }); assert.equal(d2.act, 'hold'); assert.match(d2.why_not, /cooldown/);
});
