// Live audit of the public site: endpoints, 402 header contents, hostile inputs, and a replay of one real payment header.
// Usage: node ops/audit-live.mjs [base-url] [--pay]   (--pay spends one fact price from the QA buyer in .env: an own wallet, never revenue)
import http from 'node:http'; import https from 'node:https';
const BASE = process.argv[2]?.startsWith('http') ? process.argv[2] : 'https://praeco.ochinimus.app'; const PAY = process.argv.includes('--pay');
const U = new URL(BASE); let fails = 0;
const out = (ok, name, ev) => { if (!ok) fails++; console.log(`- ${ok ? 'PASS' : 'FAIL'} ${name}: ${ev}`); };
// raw request so odd methods, raw paths and oversized headers are sent as written
const raw = (method, path, headers = {}) => new Promise((res) => {
  const r = https.request({ host: U.host, method, path, headers, timeout: 20000, insecureHTTPParser: false }, (x) => { const c = []; x.on('data', (d) => c.push(d)); x.on('end', () => res({ s: x.statusCode, h: x.headers, b: Buffer.concat(c).toString() })); });
  r.on('error', (e) => res({ s: 'ERR ' + e.code, h: {}, b: '' })); r.on('timeout', () => { r.destroy(); }); r.end();
});
const W = ['kaub-rhine-level', 'nyc-central-park-temp', 'us-unemployment-rate', 'brazil-ipca-monthly'];
// 1 endpoints
for (const p of ['/', '/docs', '/agent-guide', '/agent-guide.md', '/llms.txt', '/buyers', '/api/buyers', '/api/overview', '/health', '/catalog', '/ledger', '/.well-known/agent-card.json', '/agent.json']) { const r = await raw('GET', p); out(r.s === 200 && r.b.length > 0, `GET ${p}`, `${r.s}, ${r.b.length} bytes`); }
// 2 402 contents
for (const w of W) {
  const r = await raw('GET', '/fact/' + w); let ev = r.s, ok = false;
  try { const q = JSON.parse(Buffer.from(r.h['payment-required'], 'base64').toString()); const a = q.accepts; const first = a[0]; ok = r.s === 402 && first.network === 'hedera:testnet' && first.asset === '0.0.0' && first.payTo === '0.0.10386821' && ['5000000', '1000000'].includes(String(first.amount)); ev = `402; first offer ${first.network} ${first.asset} payTo ${first.payTo} amount ${first.amount}; ${a.length} offers, no value in body: ${!/"value"/.test(r.b)}`; } catch (e) { ev = r.s + ' header parse failed: ' + e.message; }
  out(ok, `402 quote ${w}`, ev);
}
// 3 hostile
const k = '/fact/kaub-rhine-level'; const chk = (name, r, want) => out(want.includes(r.s), name, String(r.s));
chk('HEAD (no bypass)', await raw('HEAD', k), [402]); for (const m of ['POST', 'PUT', 'DELETE']) chk(m, await raw(m, k), [404, 405, 402]); chk('OPTIONS', await raw('OPTIONS', k), [200, 204, 404]);
chk('/fact/nope', await raw('GET', '/fact/nope'), [404]); chk('traversal %2f', await raw('GET', '/fact/..%2f..%2fetc%2fpasswd'), [400, 404]); chk('traversal ../', await raw('GET', '/fact/../../etc/passwd'), [400, 404]);
chk('trailing slash', await raw('GET', k + '/'), [402]); chk('upper case', await raw('GET', '/fact/KAUB-RHINE-LEVEL'), [402, 404]); chk('query string', await raw('GET', k + '?x=1'), [402]);
for (const p of ['/.env', '/src/app.mjs', '/state/outsiders.md', '/state/praeco.db', '/ens/runtime.key', '/package.json', '/.git/config', '/topics.json']) { const r = await raw('GET', p); out(r.s === 404 && !/PRIVATE|HEDERA_|process\.env/.test(r.b), `GET ${p}`, String(r.s)); }
const big = await raw('GET', '/fact/' + 'a'.repeat(10000)); out([400, 404, 414, 431].includes(big.s) || String(big.s).startsWith('ERR'), '10 kB path', String(big.s));
for (const [name, h] of [['forged payment-signature', 'eyJ4NDAyVmVyc2lvbiI6Mn0='], ['malformed base64', '!!!not base64@@@'], ['oversized payment-signature', 'A'.repeat(20000)], ['empty payment-signature', '']]) { const r = await raw('GET', k, { 'payment-signature': h }); out(r.s !== 200 && !/"value"/.test(r.b), name, String(r.s)); }
const r2 = await raw('GET', k, { 'x-payment': 'eyJ4NDAyVmVyc2lvbiI6MX0=' }); out(r2.s !== 200, 'forged x-payment (v1 header)', String(r2.s));
// 4 paid call + replay
if (PAY) {
  const { x402Client } = await import('@x402/core/client'); const { wrapFetchWithPayment } = await import('@x402/fetch'); const { createClientHederaSigner } = await import('@x402/hedera'); const { ExactHederaScheme } = await import('@x402/hedera/exact/client'); const { PrivateKey } = await import('@hiero-ledger/sdk'); const { loadEnv } = await import('../src/env.mjs');
  const e = loadEnv(); const signer = createClientHederaSigner(e.QA_BUYER_ID, PrivateKey.fromStringECDSA(e.QA_BUYER_KEY.replace(/^0x/, '')), { network: 'hedera:testnet' });
  const client = x402Client.fromConfig({ schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }], spendControls: { allowedAssets: [{ network: 'hedera:testnet', asset: '0.0.0', maxAmountPerPayment: '50000000' }] }, policies: [(v, reqs) => reqs.filter((x) => x.asset === '0.0.0')] });
  let seen = null; const spy = (u, init = {}) => { const h = new Headers(u instanceof Request ? u.headers : init.headers || {}); if (init.headers) for (const [a, b] of new Headers(init.headers)) h.set(a, b); const sig = h.get('payment-signature') || h.get('x-payment'); if (sig) seen = { name: h.has('payment-signature') ? 'payment-signature' : 'x-payment', sig }; return fetch(u, init); };
  const res = await wrapFetchWithPayment(spy, client)(BASE + k); const body = await res.text();
  out(res.status === 200 && /value|sha/i.test(body), 'paid call with the QA buyer (snippet client, HBAR-only policy)', `${res.status}, ${body.length} bytes, payment-response header ${(res.headers.get('payment-response') || '').length} chars`);
  if (seen) { const rep = await fetch(BASE + k, { headers: { [seen.name]: seen.sig } }); const rb = await rep.text(); out(rep.status !== 200 && !/"value"/.test(rb), 'replay of the same payment header', `${rep.status}${rep.status === 402 ? ' (refused, quote issued again)' : ''}`); } else out(false, 'replay', 'could not capture the payment header');
  // spend guard: a client capped at 0.01 HBAR must refuse the 0.05 price when fresh, or pay the stale 0.01; capped at 1 tinybar it must always refuse
  const tiny = x402Client.fromConfig({ schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }], spendControls: { allowedAssets: [{ network: 'hedera:testnet', asset: '0.0.0', maxAmountPerPayment: '1' }] }, policies: [(v, reqs) => reqs.filter((x) => x.asset === '0.0.0')] });
  let refused = false, st = 0; try { const rr = await wrapFetchWithPayment(fetch, tiny)(BASE + k); st = rr.status; refused = rr.status !== 200; } catch (x) { refused = true; st = x.message.slice(0, 80); }
  out(refused, 'spend guard: client capped at 1 tinybar refuses the quote', String(st));
}
console.log(`\nfails: ${fails}`); process.exit(fails ? 1 : 0);
