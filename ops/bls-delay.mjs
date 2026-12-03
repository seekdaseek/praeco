// After the 4 Dec 2026 13:30Z release: when did we first see the new period, when was it sealed, and the delay vs 13:30:00Z.
import { readFileSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const REL = Date.parse('2026-12-04T13:30:00Z'); const db = new DatabaseSync(new URL('../state/praeco.db', import.meta.url).pathname);
const rows = db.prepare("SELECT * FROM facts WHERE watcher='us-unemployment-rate' ORDER BY n").all();
const f = rows.find((r) => r.src_id === '2026-M11');
const log = existsSync(new URL('../state/window.log', import.meta.url)) ? readFileSync(new URL('../state/window.log', import.meta.url), 'utf8').trim().split('\n') : [];
console.log('window polls logged:', log.length, 'first:', log[0] || '-', 'last:', log.at(-1) || '-');
if (!f) { console.log('NOT SEALED: no 2026-M11 fact yet. Latest id:', rows.at(-1)?.src_id); process.exit(0); }
const ct = f.consensus ? Number(f.consensus.split('.')[0]) * 1000 + Number(f.consensus.split('.')[1].slice(0, 3)) : null;
console.log('value', f.value, 'fetched', f.fetched, 'HCS seq', f.seq, 'consensus', f.consensus);
console.log('fetch-after-release s:', ((Date.parse(f.fetched) - REL) / 1000).toFixed(1), ' consensus-after-release s:', ct ? ((ct - REL) / 1000).toFixed(1) : 'n/a', ' within 60 s:', ct ? ct - REL <= 60000 : 'n/a');
