import express from 'express';
import { paymentMiddleware } from '@x402/express';
import { x402ResourceServer, HTTPFacilitatorClient } from '@x402/core/server';
import { ExactHederaScheme } from '@x402/hedera/exact/server';
import { loadEnv, topics } from './env.mjs';
import { WATCHERS } from './watchers.mjs';
import { submit } from './seal.mjs';
import { tick } from './tick.mjs';
import { lastFact, allFacts, addSale, allSales } from './store.mjs';

const env = loadEnv();
const NET = `hedera:${env.HEDERA_NETWORK}`;
const FAC = env.HEDERA_NETWORK === 'mainnet' ? 'https://api.blocky402.com' : 'https://api.testnet.blocky402.com';
const PORT = Number(env.PORT || 3045);
// Adaptive price in tinybars: a value fetched under 10 min ago costs 0.05 HBAR, older 0.01 HBAR.
const FRESH_MS = 10 * 60e3, P_FRESH = '5000000', P_STALE = '1000000';
export const priceFor = (fact, now = Date.now()) => (fact && now - Date.parse(fact.fetched) < FRESH_MS ? P_FRESH : P_STALE);

const rs = new x402ResourceServer(new HTTPFacilitatorClient({ url: FAC })).register('hedera:*', new ExactHederaScheme({ defaultAssets: {} }));
// Every settled payment goes to the ledger table and to the ledger HCS topic. QA wallets are flagged so they never count as revenue.
const OWN = new Set([env.HEDERA_ACCOUNT_ID, env.QA_BUYER_ID].filter(Boolean));
rs.onAfterSettle(async (ctx) => {
  try {
    const r = ctx.result; if (!r.success) return;
    const w = String(ctx.paymentPayload.resource?.url || '').split('/fact/')[1]; const f = lastFact(w);
    const sale = { watcher: w, payer: r.payer || null, amount: ctx.requirements.amount, asset: 'HBAR', tx: r.transaction, fact_n: f?.n ?? null };
    addSale(sale);
    await submit('ledger', { v: 1, t: 'sale', w, amt: sale.amount, a: 'HBAR', payer: sale.payer, tx: sale.tx, own: OWN.has(sale.payer), at: new Date().toISOString() });
  } catch (e) { console.error('ledger', e.message); }
});
const routes = {};
for (const w of Object.keys(WATCHERS)) routes[`GET /fact/${w}`] = {
  accepts: { scheme: 'exact', network: NET, payTo: env.HEDERA_ACCOUNT_ID, price: () => ({ amount: priceFor(lastFact(w)), asset: '0.0.0' }) },
  description: WATCHERS[w].title, mimeType: 'application/json',
};
const app = express();
app.set('trust proxy', true);
const proof = (f) => f && ({ watcher: f.watcher, sourceId: f.src_id, value: f.value, unit: f.unit, sourceUrl: f.url, documentSha256: f.sha256, fetchedAt: f.fetched,
  hcs: { network: env.HEDERA_NETWORK, topicId: topics().facts.topicId, sequence: f.seq, consensusTimestamp: f.consensus, tx: f.tx_id } });
// Free: what we sell and the sealed proof metadata (no values).
app.get('/health', (q, r) => r.json({ ok: true, network: NET }));
app.get('/catalog', (q, r) => r.json({ network: NET, payTo: env.HEDERA_ACCOUNT_ID, asset: 'HBAR', topics: topics(),
  items: Object.entries(WATCHERS).map(([k, w]) => ({ path: `/fact/${k}`, title: w.title, price: { freshUnder10min: P_FRESH, otherwise: P_STALE, unit: 'tinybar' }, latestSealed: (({ value, ...m }) => m)(proof(lastFact(k)) || {}) })) }));
app.get('/ledger', (q, r) => r.json({ sales: allSales().map((x) => ({ ...x, ownWallet: OWN.has(x.payer) })), hcsTopic: topics().ledger.topicId, note: 'each tx is verifiable on HashScan' }));
app.use(paymentMiddleware(routes, rs));
app.get('/fact/:w', (req, res) => { const f = lastFact(req.params.w); if (!f) return res.status(404).json({ error: 'no fact yet' });
  res.json(proof(f)); });
app.listen(PORT, '127.0.0.1', () => console.log('praeco listening', PORT, NET));
for (const [n, w] of Object.entries(WATCHERS)) { const run = () => tick(n).then((r) => r.status === 'sealed' && console.log(JSON.stringify(r))).catch((e) => console.error(n, e.message)); run(); setInterval(run, w.everyMs); }
