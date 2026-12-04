import express from 'express';
import { paymentMiddleware } from '@x402/express';
import { x402ResourceServer, HTTPFacilitatorClient } from '@x402/core/server';
import { ExactHederaScheme } from '@x402/hedera/exact/server';
import { topics } from './env.mjs';
import { WATCHERS } from './watchers.mjs';
import { submit as hcsSubmit } from './seal.mjs';
import { guideMarkdown } from './guide.mjs';
import { buyersFrom, ensRelationship } from './buyers.mjs';
import { lastFact, addSale, allSales, allFacts, allCosts, allDecisions, allSpeed } from './store.mjs';
import { readFileSync } from 'node:fs';

// Adaptive price in tinybars: a value fetched under 10 min ago costs 0.05 HBAR, older 0.01 HBAR.
const FRESH_MS = 10 * 60e3, P_FRESH = '5000000', P_STALE = '1000000';
export const priceFor = (fact, now = Date.now()) => (fact && now - Date.parse(fact.fetched) < FRESH_MS ? P_FRESH : P_STALE);
// USDC offer (second in the list, so a default client keeps paying HBAR): Circle's Hedera USDC, 6 decimals. Fresh $0.01, otherwise $0.002 (placeholder prices, the author's call).
export const USDC_ASSET = { testnet: '0.0.429274', mainnet: '0.0.456858' }; const U_FRESH = '10000', U_STALE = '2000';
export const usdcPriceFor = (fact, now = Date.now()) => (fact && now - Date.parse(fact.fetched) < FRESH_MS ? U_FRESH : U_STALE);
export const assetLabel = (a) => (a === '0.0.0' ? 'HBAR' : 'USDC');

// own = the author's wallets (never revenue); reciprocal = a team we barter with (we buy from them, they buy from us); outside = anyone else.
export const relationship = (payer, own, recip) => (own.has(payer) ? 'own' : recip.has(payer) ? 'reciprocal' : 'outside');
// Every settled payment goes to the ledger table and to the ledger HCS topic. Own/QA wallets are flagged so they never count as revenue.
export async function recordSale(ctx, { own, recip = new Set(), submit = hcsSubmit }) {
  const r = ctx.result; if (!r.success) return null;
  const w = String(ctx.paymentPayload.resource?.url || '').split('/fact/')[1]; const f = lastFact(w);
  const sale = { watcher: w, payer: r.payer || null, amount: ctx.requirements.amount, asset: assetLabel(ctx.requirements.asset), tx: r.transaction, fact_n: f?.n ?? null };
  addSale(sale);
  await submit('ledger', { v: 1, t: 'sale', w, amt: sale.amount, a: sale.asset, payer: sale.payer, tx: sale.tx, own: own.has(sale.payer), rel: relationship(sale.payer, own, recip), at: new Date().toISOString() });
  return sale;
}

export function createApp(env, { facilitator, submit } = {}) {
const NET = `hedera:${env.HEDERA_NETWORK}`;
const FAC = env.HEDERA_NETWORK === 'mainnet' ? 'https://api.blocky402.com' : 'https://api.testnet.blocky402.com';
const OWN = new Set([env.HEDERA_ACCOUNT_ID, env.QA_BUYER_ID, ...String(env.OWN_ACCOUNTS || '').split(',').map((x) => x.trim())].filter(Boolean)); // the author's own wallets never count as revenue
const RECIP = new Set(String(env.RECIPROCAL_ACCOUNTS || '').split(',').map((x) => x.trim()).filter(Boolean)); // barter partners, e.g. Spread
const rs = new x402ResourceServer(facilitator || new HTTPFacilitatorClient({ url: FAC })).register('hedera:*', new ExactHederaScheme({ defaultAssets: {} }));
rs.onAfterSettle((ctx) => recordSale(ctx, { own: OWN, recip: RECIP, submit }).catch((e) => console.error('ledger', e.message)));
const routes = {};
for (const w of Object.keys(WATCHERS)) routes[`GET /fact/${w}`] = {
  accepts: [{ scheme: 'exact', network: NET, payTo: env.HEDERA_ACCOUNT_ID, price: () => ({ amount: priceFor(lastFact(w)), asset: '0.0.0' }) },
    { scheme: 'exact', network: NET, payTo: env.HEDERA_ACCOUNT_ID, price: () => ({ amount: usdcPriceFor(lastFact(w)), asset: USDC_ASSET[env.HEDERA_NETWORK] }) }],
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
app.get('/ledger', (q, r) => r.json({ sales: allSales().map((x) => ({ ...x, ownWallet: OWN.has(x.payer), relationship: relationship(x.payer, OWN, RECIP) })), hcsTopic: topics().ledger.topicId, note: 'each tx is verifiable on HashScan' }));
const PAGE = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
app.get('/', (q, r) => r.type('html').send(PAGE));
const DOCS = readFileSync(new URL('../public/docs.html', import.meta.url), 'utf8');
const baseUrl = (q) => env.PUBLIC_URL || `${q.protocol}://${q.get('host')}`;
const guide = (q) => guideMarkdown({ usdc: USDC_ASSET[env.HEDERA_NETWORK], base: baseUrl(q), network: env.HEDERA_NETWORK, account: env.HEDERA_ACCOUNT_ID, topics: topics(), watchers: WATCHERS, pFresh: P_FRESH, pStale: P_STALE, speed: allSpeed(5), page: PAGE });
app.get(['/agent-guide', '/llms.txt', '/agent-guide.md'], (q, r) => r.type('text/markdown; charset=utf-8').send(guide(q)));
app.get('/docs', (q, r) => r.type('html').send(DOCS));
const BUYERS_PAGE = readFileSync(new URL('../public/buyers.html', import.meta.url), 'utf8');
app.get('/buyers', (q, r) => r.type('html').send(BUYERS_PAGE));
app.get('/api/buyers', async (q, r) => { const bs = buyersFrom(allSales(), (p) => relationship(p, OWN, RECIP));
  for (const b of bs) b.ens = await (env.ensLookup || ensRelationship)(b.ensName); r.json({ network: env.HEDERA_NETWORK, buyers: bs }); });
const CARD = readFileSync(new URL('../public/agent-card.json', import.meta.url), 'utf8');
for (const p of ['/.well-known/agent-card.json', '/agent.json']) app.get(p, (q, r) => r.type('json').send(CARD)); // ERC-8004 registration file
// Public overview: sealed-proof metadata (never the sold values), the books, and the treasury decisions.
app.get('/api/overview', (q, r) => {
  const sales = allSales().map((x) => ({ ...x, ownWallet: OWN.has(x.payer), relationship: relationship(x.payer, OWN, RECIP) })); const decisions = allDecisions(15);
  r.json({ network: env.HEDERA_NETWORK, account: env.HEDERA_ACCOUNT_ID, topics: Object.fromEntries(['facts', 'ledger', 'decisions'].map((k) => [k, topics()[k].topicId])),
    facts: allFacts(15).map(({ value, ...m }) => m), sales: sales.slice(0, 30), costs: allCosts().slice(0, 30), decisions, speed: allSpeed(10),
    counts: { facts: allFacts(100000).length, sales: sales.length, outsidePayers: new Set(sales.filter((x) => x.relationship === 'outside').map((x) => x.payer)).size, reciprocalPayers: new Set(sales.filter((x) => x.relationship === 'reciprocal').map((x) => x.payer)).size, costs: allCosts().length, swaps: decisions.filter((d) => d.act === 'swap' && d.tx).length } });
});
app.use(paymentMiddleware(routes, rs));
app.get('/fact/:w', (req, res) => { const f = lastFact(req.params.w); if (!f) return res.status(404).json({ error: 'no fact yet' });
  res.json(proof(f)); });
return app;
}
