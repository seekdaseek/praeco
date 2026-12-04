// Mints the buyers.praeco.eth subname records for every outside or reciprocal buyer that does not have one yet. Run on the Mac (it holds the ENS key).
import { execFileSync } from 'node:child_process';
const base = process.argv[2] || 'https://praeco.ochinimus.app';
const { buyers } = await (await fetch(base + '/api/buyers')).json(); let n = 0;
for (const b of buyers.filter((x) => !x.ens)) {
  const label = b.ensName.split('.')[0]; console.log('minting', b.ensName, b.relationship);
  execFileSync('node', [new URL('./ens-buyer.mjs', import.meta.url).pathname, label, b.payer, b.relationship, b.firstTx || 'none'], { stdio: 'inherit' }); n++;
}
console.log(n ? `${n} subname(s) written` : 'nothing to do: every buyer already has a subname');
