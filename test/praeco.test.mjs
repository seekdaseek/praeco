import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.PRAECO_DB = join(mkdtempSync(join(tmpdir(), 'praeco-')), 't.db');
const { sha256, factMessage } = await import('../src/seal.mjs');
const { tick } = await import('../src/tick.mjs');
const { addFact, lastFact, allSales } = await import('../src/store.mjs');
const { createApp, priceFor, recordSale } = await import('../src/app.mjs');
const { WATCHERS, spend, inWindow } = await import('../src/watchers.mjs');

const doc = Buffer.from('{"timestamp":"2026-12-03T18:00:00+01:00","value":107.0}');
const fake = (id, value = 107) => async () => ({ watcher: 'kaub-rhine-level', url: 'https://example.test/x', fetchedAt: new Date().toISOString(), buf: doc, id, value, unit: 'cm' });

test('sealing: sha256 of the fetched document and a message that fits HCS', () => {
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const m = factMessage({ ...(fake('a')()), watcher: 'w', url: 'https://x', id: 'a', value: 1, unit: 'cm', buf: doc, fetchedAt: '2026-12-03T00:00:00Z' });
  assert.equal(m.sha256, sha256(doc)); assert.ok(Buffer.byteLength(JSON.stringify(m)) < 1000);
});

test('parsers read the real source formats', () => {
  assert.deepEqual(WATCHERS['kaub-rhine-level'].parse(doc), { id: '2026-12-03T18:00:00+01:00', value: 107, unit: 'cm' });
  const bls = Buffer.from(JSON.stringify({ Results: { series: [{ data: [{ year: '2026', period: 'M11', value: '4.2' }] }] } }));
  assert.deepEqual(WATCHERS['us-unemployment-rate'].parse(bls), { id: '2026-M11', value: 4.2, unit: 'percent' });
  const ibge = Buffer.from(JSON.stringify([{ resultados: [{ series: [{ serie: { 202610: '0.14' } }] }] }]));
  assert.deepEqual(WATCHERS['brazil-ipca-monthly'].parse(ibge), { id: '202610', value: 0.14, unit: 'percent' });
  assert.throws(() => WATCHERS['kaub-rhine-level'].parse(Buffer.from('{}')));
});

test('dedupe: same source id seals once, a new id seals again', async () => {
  let sealed = 0; const seal = async () => ({ txId: 't', seq: ++sealed });
  const d = (id) => ({ fetchWatcher: fake(id), sealFact: seal, settle: false });
  assert.equal((await tick('kaub-rhine-level', d('A'))).status, 'sealed');
  assert.equal((await tick('kaub-rhine-level', d('A'))).status, 'unchanged');
  assert.equal((await tick('kaub-rhine-level', d('B'))).status, 'sealed');
  assert.equal(sealed, 2); assert.equal(lastFact('kaub-rhine-level').src_id, 'B');
});

test('rate budget and release window', () => {
  const day = new Date('2099-01-01T00:00:00Z');
  for (let i = 0; i < 3; i++) assert.equal(spend('t-budget', 3, day), true);
  assert.equal(spend('t-budget', 3, day), false);
  assert.equal(spend('t-budget', 3, new Date('2099-01-02T00:00:00Z')), true);
  const w = WATCHERS['us-unemployment-rate'];
  assert.equal(inWindow(w, Date.parse('2026-12-04T13:30:00Z')), true);
  assert.equal(inWindow(w, Date.parse('2026-12-04T13:00:00Z')), false);
});

const stubFac = { getSupported: async () => ({ kinds: [{ x402Version: 2, scheme: 'exact', network: 'hedera:testnet', extra: { feePayer: '0.0.7162784' } }], extensions: [], signers: {} }), verify: async () => ({ isValid: false }), settle: async () => ({ success: false }) };
const env = { HEDERA_NETWORK: 'testnet', HEDERA_ACCOUNT_ID: '0.0.10386821', QA_BUYER_ID: '0.0.11716305' };
async function quote(app, path) {
  const srv = app.listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
  try {
    const r = await fetch(`http://127.0.0.1:${srv.address().port}${path}`);
    const h = r.headers.get('payment-required');
    return { status: r.status, pr: h && JSON.parse(Buffer.from(h, 'base64').toString()) };
  } finally { srv.close(); }
}

test('402 pricing: fresh costs more than stale, quote names HBAR and the payee', async () => {
  const now = Date.now();
  assert.equal(priceFor({ fetched: new Date(now - 60e3).toISOString() }, now), '5000000');
  assert.equal(priceFor({ fetched: new Date(now - 11 * 60e3).toISOString() }, now), '1000000');
  assert.equal(priceFor(undefined, now), '1000000');
  const app = createApp(env, { facilitator: stubFac });
  const fresh = await quote(app, '/fact/kaub-rhine-level');
  assert.equal(fresh.status, 402); const a = fresh.pr.accepts[0];
  assert.deepEqual([a.amount, a.asset, a.payTo, a.network], ['5000000', '0.0.0', '0.0.10386821', 'hedera:testnet']);
  assert.deepEqual([fresh.pr.accepts[1].asset, fresh.pr.accepts[1].amount, fresh.pr.accepts[1].payTo], ['0.0.429274', '10000', '0.0.10386821']); // USDC second, HBAR stays first
  addFact({ watcher: 'nyc-central-park-temp', id: 'old', value: 1, unit: 'degC', url: 'u', fetchedAt: new Date(now - 3600e3).toISOString() }, { sha: 's', txId: 't', seq: 9 });
  assert.equal((await quote(app, '/fact/nyc-central-park-temp')).pr.accepts[0].amount, '1000000');
});

test('free routes stay free and /fact never returns a value without payment', async () => {
  const app = createApp(env, { facilitator: stubFac }); const srv = app.listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    assert.equal((await fetch(base + '/health')).status, 200);
    const cat = await (await fetch(base + '/catalog')).json();
    assert.ok(cat.items.length === 4 && cat.items.every((i) => !('value' in i.latestSealed)));
    const unpaid = await fetch(base + '/fact/kaub-rhine-level'); assert.equal(unpaid.status, 402);
    assert.ok(!(await unpaid.text()).includes('"value"'));
    assert.equal((await fetch(base + '/fact/kaub-rhine-level', { method: 'HEAD' })).status, 402);
  } finally { srv.close(); }
});

test('ledger: a settled payment is stored, sealed on the ledger topic, own wallets flagged', async () => {
  const sent = [];
  const ctx = (payer) => ({ result: { success: true, payer, transaction: '0.0.7162784@1.2' }, requirements: { amount: '5000000' }, paymentPayload: { resource: { url: 'https://h/fact/kaub-rhine-level' } } });
  const own = new Set(['0.0.11716305']);
  const s1 = await recordSale(ctx('0.0.11716305'), { own, submit: async (t, m) => sent.push([t, m]) });
  const s2 = await recordSale(ctx('0.0.99999999'), { own, submit: async (t, m) => sent.push([t, m]) });
  assert.equal(s1.amount, '5000000'); assert.ok(s2.fact_n);
  assert.deepEqual(sent.map((x) => [x[0], x[1].own, x[1].tx]), [['ledger', true, '0.0.7162784@1.2'], ['ledger', false, '0.0.7162784@1.2']]);
  assert.equal(allSales().length, 2);
  assert.equal(await recordSale({ ...ctx('x'), result: { success: false } }, { own, submit: async () => { throw new Error('no'); } }), null);
});

test('public page and overview: no sold values leak, topics and counts present', async () => {
  const app = createApp(env, { facilitator: stubFac }); const srv = app.listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const page = await fetch(base + '/'); assert.equal(page.status, 200); const body = await page.text(); assert.match(body, /hashscan\.io/); assert.match(body, /wrapFetchWithPayment/); assert.match(body, /fact\/\$\{process\.argv\[2\]\}/);
    const o = await (await fetch(base + '/api/overview')).json();
    assert.ok(o.topics.facts && o.topics.ledger && o.topics.decisions); assert.ok(o.facts.every((f) => !('value' in f)));
    assert.equal(typeof o.counts.outsidePayers, 'number');
    const card = await (await fetch(base + '/.well-known/agent-card.json')).json(); assert.equal(card.name, 'praeco'); assert.equal(card.x402Support, true);
  } finally { srv.close(); }
});

const { inputAllowed, quoteAllowed, sellerFor } = await import('../src/inputs.mjs');
test('inputs: allowlist, per-seller cap, quote check', () => {
  assert.equal(inputAllowed('https://evil.example/x', 0), 'seller not on the allowlist');
  assert.equal(inputAllowed('https://spread-agent.vercel.app.evil.example/x', 0), 'seller not on the allowlist');
  assert.equal(inputAllowed('https://spread-agent.vercel.app/signal/divergence', 4), 'daily input purchase cap reached');
  assert.equal(inputAllowed('https://spread-agent.vercel.app/signal/divergence', 0), null);
  const s = sellerFor('https://spread-agent.vercel.app/signal/divergence');
  const q = (amount, asset = '0.0.0', network = 'hedera:testnet') => ({ accepts: [{ scheme: 'exact', network, asset, amount }] });
  assert.equal(quoteAllowed(q('1000000'), s, 'hedera:testnet'), null);
  assert.match(quoteAllowed(q('5000001'), s, 'hedera:testnet'), /above the cap/);
  assert.match(quoteAllowed(q('1000000', '0.0.456858'), s, 'hedera:testnet'), /no HBAR exact offer/);
  assert.match(quoteAllowed({}, s, 'hedera:testnet'), /no HBAR exact offer/);
});

test('relationship: own, reciprocal (barter) and outside are kept apart', async () => {
  const { relationship } = await import('../src/app.mjs');
  const own = new Set(['0.0.1']), rec = new Set(['0.0.2']);
  assert.equal(relationship('0.0.1', own, rec), 'own'); assert.equal(relationship('0.0.2', own, rec), 'reciprocal'); assert.equal(relationship('0.0.3', own, rec), 'outside');
  assert.equal(relationship('0.0.1', own, new Set(['0.0.1'])), 'own'); // an own wallet is never relabelled as barter
});

test('agent guide: generated from live state, snippet equals the page, no sold values', async () => {
  const { guideMarkdown, snippetFromPage } = await import('../src/guide.mjs');
  const { readFileSync } = await import('node:fs');
  const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const snip = snippetFromPage(page); assert.match(snip, /wrapFetchWithPayment/); assert.match(snip, /asset: '0\.0\.0'/);
  const md = guideMarkdown({ base: 'https://x.test', network: 'testnet', account: '0.0.1', topics: { facts: { topicId: '0.0.2' }, ledger: { topicId: '0.0.3' }, decisions: { topicId: '0.0.4' } },
    watchers: { w1: { title: 'Thing one' } }, pFresh: '5000000', pStale: '1000000', speed: [{ watcher: 'w1', src_id: 'id1', delay_s: 41.2, consensus: '1.2' }], page });
  assert.match(md, /GET https:\/\/x\.test\/fact\/w1/); assert.match(md, /0\.05 HBAR/); assert.match(md, /0\.01 HBAR/); assert.match(md, /41\.2 s/);
  assert.match(md, /@x402\/core/); assert.match(md, /Blocky402/); assert.match(md, /topics\/0\.0\.2\/messages/); assert.ok(md.includes(snip));
  const { createApp } = await import('../src/app.mjs');
  const app = createApp({ HEDERA_NETWORK: 'testnet', HEDERA_ACCOUNT_ID: '0.0.10386821' }, { facilitator: { getSupported: async () => ({ kinds: [], extensions: [], signers: {} }) } });
  const srv = app.listen(0); const port = srv.address().port;
  for (const p of ['/agent-guide', '/llms.txt', '/docs']) { const r = await fetch(`http://127.0.0.1:${port}${p}`); assert.equal(r.status, 200, p); }
  const g = await (await fetch(`http://127.0.0.1:${port}/llms.txt`)).text(); assert.match(g, /^# praeco agent guide/); srv.close();
});

test('buyers: own wallets excluded, grouped per payer, oldest purchase first, ENS name from the account id', async () => {
  const { buyersFrom, ensNameFor, labelFor } = await import('../src/buyers.mjs');
  assert.equal(labelFor('0.0.11695211'), '0-0-11695211'); assert.equal(ensNameFor('0.0.5'), '0-0-5.buyers.praeco.eth');
  const rel = (p) => ({ '0.0.1': 'own', '0.0.2': 'reciprocal' }[p] || 'outside');
  const sales = [{ ts: '2026-12-04T10:05:00Z', payer: '0.0.2', tx: 'b' }, { ts: '2026-12-04T10:00:00Z', payer: '0.0.2', tx: 'a' }, { ts: '2026-12-04T10:01:00Z', payer: '0.0.1', tx: 'o' }, { ts: '2026-12-04T10:02:00Z', payer: '0.0.3', tx: 'c' }];
  const b = buyersFrom(sales, rel); assert.equal(b.length, 2);
  const two = b.find((x) => x.payer === '0.0.2'); assert.equal(two.purchases, 2); assert.equal(two.firstTx, 'a'); assert.equal(two.relationship, 'reciprocal');
  assert.equal(b.find((x) => x.payer === '0.0.3').relationship, 'outside'); assert.equal(b.some((x) => x.payer === '0.0.1'), false);
});

test('ledger: a USDC payment is stored as USDC with its atomic amount', async () => {
  const { recordSale, relationship } = await import('../src/app.mjs'); const sealed = [];
  await recordSale({ result: { success: true, payer: '0.0.777', transaction: '0.0.7162784@1.2' }, paymentPayload: { resource: { url: 'https://x/fact/kaub-rhine-level' } }, requirements: { amount: '10000', asset: '0.0.429274' } },
    { own: new Set(), recip: new Set(['0.0.777']), submit: async (t, m) => { sealed.push([t, m]); return { seq: 1 }; } });
  const s = allSales().find((x) => x.payer === '0.0.777'); assert.equal(s.asset, 'USDC'); assert.equal(s.amount, '10000');
  assert.equal(sealed[0][1].a, 'USDC'); assert.equal(sealed[0][1].rel, 'reciprocal');
});
