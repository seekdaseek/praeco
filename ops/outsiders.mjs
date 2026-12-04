// Lists sales from payers that are not the author's wallets; appends new ones (deduped by tx) to state/outsiders.md with a HashScan link.
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
const BASE = process.env.PRAECO_URL || 'http://127.0.0.1:3045'; const OUT = process.env.OUTSIDERS_FILE || new URL('../state/outsiders.md', import.meta.url);
const o = await (await fetch(BASE + '/api/overview')).json(); const seen = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
const hs = (net, tx) => `https://hashscan.io/${net}/transaction/${tx.replace('@', '-').replace(/\.(\d+)$/, '-$1')}`;
let added = 0;
for (const s of o.sales.filter((x) => !x.ownWallet && x.tx)) {
  if (seen.includes(s.tx)) continue;
  appendFileSync(OUT, `- ${s.ts} [${s.relationship || 'outside'}] payer ${s.payer} bought ${s.watcher} for ${s.asset === 'USDC' ? Number(s.amount) / 1e6 + ' USDC' : Number(s.amount) / 1e8 + ' HBAR'}: [${s.tx}](${hs(o.network, s.tx)})\n`); added++;
}
console.log(`outside payers: ${o.counts.outsidePayers}, new lines: ${added}`);
