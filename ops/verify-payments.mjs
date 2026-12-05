// Re-checks every payment and swap the agent has booked against the Hedera mirror node. Usage: node ops/verify-payments.mjs <base-url>
// Prints one markdown line per transaction: result, the HBAR moved to/from the agent account, HashScan link.
const base = process.argv[2] || 'https://praeco.ochinimus.app'; const MIRROR = 'https://testnet.mirrornode.hedera.com/api/v1'; const ME = '0.0.10386821';
const ov = await (await fetch(base + '/api/overview')).json();
const rows = [...(ov.sales || []).map((s) => ['sale', s.tx, s.payer]), ...(ov.costs || []).filter((c) => c.tx).map((c) => ['cost', c.tx, c.note]), ...(ov.decisions || []).filter((d) => d.tx).map((d) => ['swap', d.tx, 'SaucerSwap'])];
let bad = 0;
for (const [kind, tx, who] of rows) {
  const id = tx.replace('@', '-').replace(/\.(\d+)$/, '-$1'); const r = await fetch(`${MIRROR}/transactions/${id}`); const j = await r.json(); const t = (j.transactions || [])[0];
  if (!t) { console.log(`- ${kind} ${tx}: NOT FOUND on mirror`); bad++; continue; }
  const mine = (t.transfers.find((x) => x.account === ME) || { amount: 0 }).amount;
  console.log(`- ${kind} | ${t.result} | ${ME} ${(mine / 1e8).toFixed(8)} HBAR | ${String(who).slice(0, 60)} | https://hashscan.io/testnet/transaction/${id}`); if (t.result !== 'SUCCESS') bad++;
}
console.log(`${rows.length} transactions checked, ${bad} not SUCCESS`); process.exit(bad ? 1 : 0);
