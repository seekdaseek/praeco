import { readFileSync } from 'node:fs';
export function loadEnv(file = new URL('../.env', import.meta.url)) {
  const out = {};
  let raw = ''; try { raw = readFileSync(file, 'utf8'); } catch { /* fresh clone: no .env, only process.env */ }
  for (const l of raw.split('\n')) {
    const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) out[l.slice(0, i)] = l.slice(i + 1).trim();
  }
  return { ...out, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k in out || /^(HEDERA|PRAECO|RHIZO|GEMINI|BLS|ENS|RECIPROCAL|PORT|TREASURY)/.test(k))) };
}
export const topics = () => JSON.parse(readFileSync(new URL('../topics.json', import.meta.url), 'utf8'));
