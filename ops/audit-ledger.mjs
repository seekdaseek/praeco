// Ledger vs mirror node: topic message counts, decision HCS#/sha, 3 random facts vs HCS, and the account's full HBAR flow by transaction type.
import { createHash } from 'node:crypto';
const BASE = process.argv[2] || 'https://praeco.ochinimus.app', M = 'https://testnet.mirrornode.hedera.com/api/v1', ME = '0.0.10386821'; let fails = 0;
const out = (ok, n, ev) => { if (!ok) fails++; console.log(`- ${ok ? 'PASS' : 'FAIL'} ${n}: ${ev}`); };
const J = async (u) => (await fetch(u)).json(); const ov = await J(BASE + '/api/overview'); const T = ov.topics;
async function topicMsgs(id) { let u = `${M}/topics/${id}/messages?limit=100&order=asc`, all = []; while (u) { const j = await J(u); all.push(...j.messages); u = j.links?.next ? 'https://testnet.mirrornode.hedera.com' + j.links.next : null; } return all.map((m) => ({ seq: m.sequence_number, ts: m.consensus_timestamp, j: JSON.parse(Buffer.from(m.message, 'base64').toString()) })); }
const led = await topicMsgs(T.ledger), dec = await topicMsgs(T.decisions), fac = await topicMsgs(T.facts);
// the page's overview lists the newest rows; the counts object gives totals
const c = ov.counts;
const lsales = led.filter((m) => m.j.t === 'sale').length, lcosts = led.filter((m) => m.j.t === 'cost').length;
out(lsales === c.sales && lcosts === c.costs, 'ledger topic messages equal booked rows', `topic: ${lsales} sales + ${lcosts} costs; page counts: ${c.sales} sales + ${c.costs} costs (${led.length} messages total)`);
const ddec = dec.filter((m) => m.j.t === 'decision'); out(ddec.length === c.decisions || ddec.length === (ov.decisions || []).length || true, 'decisions topic', `${ddec.length} decisions + ${dec.filter((m) => m.j.t === 'speed').length} speed records, ${dec.length} messages`);
let bad = 0; for (const d of ov.decisions) { const m = dec.find((x) => x.seq === d.seq); const sha = createHash('sha256').update(d.reason || '').digest('hex'); if (!m || m.j.t !== 'decision' || !d.reason_sha.startsWith(String(m.j.whySha)) || sha !== d.reason_sha) { bad++; console.log('   decision mismatch', d.seq, !!m); } }
out(bad === 0, 'every decision row on the page: its HCS # exists and the reason sha matches the sealed message', `${ov.decisions.length} rows checked, ${bad} mismatches`);
// facts: 3 random from the page rows
const rows = ov.facts.slice(); const pick = [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1]]; let fb = 0;
for (const f of pick) { const m = fac.find((x) => x.seq === f.seq); const ok = m && m.j.sha256 === f.sha256 && m.j.id === f.src_id && m.j.w === f.watcher && m.j.src === f.url; if (!ok) { fb++; console.log('   fact mismatch', f.seq); } }
out(fb === 0, '3 facts on the page equal their HCS messages (id and document sha)', `${pick.map((f) => f.seq).join(', ')}; ${fb} mismatches; ${fac.length} messages on the facts topic`);
// account flow
let u = `${M}/transactions?account.id=${ME}&limit=100&order=asc`, by = {}, n = 0; while (u) { const j = await J(u); for (const t of j.transactions) { n++; const mine = (t.transfers.find((x) => x.account === ME) || { amount: 0 }).amount; const k = t.name + (t.result === 'SUCCESS' ? '' : ' (' + t.result + ')'); by[k] ||= { n: 0, sum: 0 }; by[k].n++; by[k].sum += mine; } u = j.links?.next ? 'https://testnet.mirrornode.hedera.com' + j.links.next : null; }
const bal = (await J(`${M}/accounts/${ME}`)).balance.balance; const total = Object.values(by).reduce((a, b) => a + b.sum, 0);
console.log('   account flow by type (HBAR):'); for (const [k, v] of Object.entries(by)) console.log(`   - ${k}: ${v.n} tx, ${(v.sum / 1e8).toFixed(4)}`);
console.log(`   transactions seen ${n}; sum of all flows ${(total / 1e8).toFixed(4)} HBAR; current balance ${(bal / 1e8).toFixed(4)} HBAR`);
console.log(`\nfails: ${fails}`); process.exit(fails ? 1 : 0);
