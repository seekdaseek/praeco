// One-off: seal the speed record for releases already stored with a consensus time (computed after the fact from stored values, marked bf:1).
import { allFacts } from '../src/store.mjs';
import { recordSpeed } from '../src/speed.mjs';
for (const f of allFacts(100000)) { const r = await recordSpeed(f, { backfilled: true }); if (r) console.log('sealed speed', r.watcher, r.src_id, r.delay_s + ' s', 'seq', r.seq); }
process.exit(0);
