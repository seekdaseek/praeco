// One-off, bounded retry: run one treasury decision (Rhizo first) until a Rhizo-paid, model-decided SWAP exists on/after SINCE.
// Run from cron on Dec 5 07:10-11:00Z. Stops (and removes its own cron lines) after the first success or on the last slot.
// Usage: node ops/rhizo-swap-retry.mjs [--last]   Env: RETRY_SINCE (ISO, default 2026-12-05T00:00:00Z), RETRY_DRY=1 (no crontab edit)
import { execFileSync } from 'node:child_process';
export const MARK = '# praeco-rhizo-retry';
export const isRhizoSwap = (d) => !!d && d.act === 'swap' && !!d.tx && d.src === 'model' && /via Rhizo/.test(d.reason || '');
export const rhizoSwapSince = (decisions, sinceIso) => decisions.some((d) => d.ts >= sinceIso && isRhizoSwap(d));
export const stripRetryLines = (crontab) => crontab.split('\n').filter((l) => !l.includes(MARK)).join('\n').replace(/\n*$/, '\n');
function removeLines() {
  if (process.env.RETRY_DRY) return console.log('dry: would remove retry cron lines');
  const cur = execFileSync('crontab', ['-l'], { encoding: 'utf8' }); const next = stripRetryLines(cur);
  execFileSync('crontab', ['-'], { input: next }); console.log('retry cron lines removed:', cur.split('\n').length - next.split('\n').length, 'line(s)');
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const since = process.env.RETRY_SINCE || '2026-12-05T00:00:00Z'; const last = process.argv.includes('--last');
  const { allDecisions } = await import('../src/store.mjs'); const { runTreasury } = await import('../src/treasury.mjs');
  let done = rhizoSwapSince(allDecisions(200), since); console.log(new Date().toISOString(), done ? 'already done' : 'running one decision');
  if (!done) { const d = await runTreasury(); console.log(JSON.stringify({ act: d.act, src: d.src, hbar: d.amount_hbar, tx: d.tx, seq: d.seq, why: d.why_not, reason: String(d.reason).slice(0, 200) })); done = isRhizoSwap(d); }
  if (done || last) { console.log(done ? 'swap landed: removing retry lines' : 'last slot: removing retry lines'); removeLines(); }
  process.exit(0);
}
