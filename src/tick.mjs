// One watcher tick: fetch, dedupe on the source's own id, seal on HCS, store.
import { fetchWatcher } from './watchers.mjs';
import { sealFact, sha256, consensusTimestamp } from './seal.mjs';
import { lastFact, addFact, setConsensus, db } from './store.mjs';
import { loadEnv, topics } from './env.mjs';
import { recordSpeed } from './speed.mjs';
export async function tick(name, d = {}) {
  const { fetchWatcher: fetchW = fetchWatcher, sealFact: seal = sealFact, settle = true } = d;
  const f = await fetchW(name);
  const prev = lastFact(name);
  if (prev && prev.src_id === f.id) return { name, status: 'unchanged', id: f.id };
  const s = await seal(f);
  const r = addFact(f, { ...s, sha: sha256(f.buf) });
  const n = Number(r.lastInsertRowid);
  if (settle) setTimeout(async () => { const c = await consensusTimestamp(topics().facts.topicId, s.seq, loadEnv().HEDERA_NETWORK).catch(() => null); if (c) { setConsensus(n, c); await recordSpeed({ watcher: name, src_id: f.id, fetched: f.fetchedAt, consensus: c, seq: s.seq }).catch((e) => console.error('speed', e.message)); } }, 6000);
  return { name, status: 'sealed', id: f.id, value: f.value, seq: s.seq, tx: s.txId };
}
