import { readFileSync } from 'node:fs';
export function loadEnv(file = new URL('../.env', import.meta.url)) {
  const out = {};
  for (const l of readFileSync(file, 'utf8').split('\n')) {
    const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) out[l.slice(0, i)] = l.slice(i + 1).trim();
  }
  return { ...out, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k in out)) };
}
export const topics = () => JSON.parse(readFileSync(new URL('../topics.json', import.meta.url), 'utf8'));
