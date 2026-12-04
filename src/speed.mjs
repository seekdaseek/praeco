// Speed record: for a source with a scheduled release, seal how long it took from the published release instant to our HCS consensus timestamp.
import { WATCHERS } from './watchers.mjs';
import { addSpeed, hasSpeed } from './store.mjs';
import { submit as hcsSubmit } from './seal.mjs';
const GRACE_MS = 30 * 60e3; // a fact first seen within 30 min after a release counts as that release
export const releaseFor = (watcher, fetchedIso, W = WATCHERS) => (W[watcher]?.releases || []).find((r) => Date.parse(fetchedIso) >= Date.parse(r) && Date.parse(fetchedIso) < Date.parse(r) + GRACE_MS) || null;
// "1796391041.179213199" -> epoch milliseconds
export const consensusMs = (c) => { const [s, ns = '0'] = String(c).split('.'); return Number(s) * 1000 + Number(ns.padEnd(9, '0').slice(0, 3)); };
export const delaySeconds = (releaseIso, consensus) => Math.round((consensusMs(consensus) - Date.parse(releaseIso)) / 100) / 10;
// Seals {t:'speed'} on the decisions topic and stores it. Idempotent per (watcher, source id). backfilled = computed after the fact from stored values.
export async function recordSpeed(fact, { submit = hcsSubmit, backfilled = false, W = WATCHERS } = {}) {
  if (!fact.consensus || hasSpeed(fact.watcher, fact.src_id)) return null;
  const rel = releaseFor(fact.watcher, fact.fetched, W); if (!rel) return null;
  const delay = delaySeconds(rel, fact.consensus);
  const s = await submit('decisions', { v: 1, t: 'speed', w: fact.watcher, id: fact.src_id, rel, fetched: fact.fetched, factSeq: fact.seq, cons: fact.consensus, delayS: delay, bf: backfilled ? 1 : 0, at: new Date().toISOString() });
  const row = { watcher: fact.watcher, src_id: fact.src_id, release_at: rel, fetched: fact.fetched, consensus: fact.consensus, delay_s: delay, fact_seq: fact.seq, seq: s.seq, backfilled };
  addSpeed(row); return row;
}
