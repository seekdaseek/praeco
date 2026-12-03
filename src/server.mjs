import { loadEnv } from './env.mjs';
import { appendFileSync } from 'node:fs';
import { WATCHERS, inWindow, todayCount } from './watchers.mjs';
import { tick } from './tick.mjs';
import { createApp } from './app.mjs';
import { runTreasury } from './treasury.mjs';
const env = loadEnv();
if (env.BLS_API_KEY) process.env.BLS_API_KEY = env.BLS_API_KEY;
const PORT = Number(env.PORT || 3045);
createApp(env).listen(PORT, '127.0.0.1', () => console.log('praeco listening', PORT, env.HEDERA_NETWORK));
for (const [n, w] of Object.entries(WATCHERS)) {
  const run = () => tick(n).then((r) => r.status === 'sealed' && console.log(JSON.stringify(r))).catch((e) => console.error(n, e.message));
  if (w.windows) { // release-window polling only, paced by the day's request count
    const loop = async () => { if (inWindow(w)) { const t0 = Date.now(); await tick(n).then((r) => appendFileSync(new URL('../state/window.log', import.meta.url), `${new Date(t0).toISOString()} ${n} ${r.status} ${r.id || ''} ${r.seq ?? ''}\n`)).catch((e) => appendFileSync(new URL('../state/window.log', import.meta.url), `${new Date(t0).toISOString()} ${n} error ${e.message}\n`)); } setTimeout(loop, inWindow(w) ? w.pace(todayCount(n), !!process.env.BLS_API_KEY) : 1000); };
    loop();
  }
  else { run(); setInterval(run, w.everyMs); }
}
// Treasury: one model-proposed, limit-enforced decision per interval (testnet). Disable with TREASURY_HOURS=0.
const TH = Number(env.TREASURY_HOURS ?? 6);
if (TH > 0) setInterval(() => runTreasury().then((d) => console.log('treasury', d.act, d.src, d.amount_hbar, d.why_not || '')).catch((e) => console.error('treasury', e.message)), TH * 3600e3);
