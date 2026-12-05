// Three primary-source watchers. Each fetch returns the raw document bytes (hashed for sealing) plus the parsed value.
// Deterministic parsing only; no model calls.
const UA = { 'user-agent': 'praeco/0.1 (primary-source watcher)' };
async function get(url, post) {
  const r = await fetch(url, { ...(post ? { method: 'POST', body: JSON.stringify(post), headers: { ...UA, 'content-type': 'application/json' } } : { headers: UA }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url} HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}
export const WATCHERS = {
  // Federal waterways authority (WSV/BfG, Germany), Rhine gauge Kaub, water level in cm. New value every 15 min.
  'kaub-rhine-level': {
    title: 'Rhine water level at Kaub (cm), WSV PEGELONLINE', everyMs: 5 * 60e3,
    url: 'https://www.pegelonline.wsv.de/webservices/rest-api/v2/stations/KAUB/W/currentmeasurement.json',
    parse(buf) { const j = JSON.parse(buf); if (typeof j.value !== 'number') throw new Error('no value'); return { id: j.timestamp, value: j.value, unit: 'cm' }; },
  },
  // US National Weather Service, Central Park (KNYC) latest observation.
  'nyc-central-park-temp': {
    title: 'Central Park observed temperature (C), NWS KNYC', everyMs: 10 * 60e3,
    url: 'https://api.weather.gov/stations/KNYC/observations/latest',
    parse(buf) { const p = JSON.parse(buf).properties; if (typeof p.temperature?.value !== 'number') throw new Error('no value'); return { id: p.timestamp, value: p.temperature.value, unit: 'degC' }; },
  },
  // IBGE (Brazil, Portuguese-language statistics office): IPCA monthly inflation, headline index. A new period id appears when IBGE publishes the next month.
  'brazil-ipca-monthly': {
    title: 'Brazil IPCA monthly inflation (%), IBGE SIDRA table 7060', everyMs: 30 * 60e3,
    url: 'https://servicodados.ibge.gov.br/api/v3/agregados/7060/periodos/-1/variaveis/63?localidades=N1%5Ball%5D&classificacao=315%5B7169%5D',
    parse(buf) { const s = JSON.parse(buf)[0].resultados[0].series[0].serie; const k = Object.keys(s)[0]; const v = Number(s[k]); if (!k || !Number.isFinite(v)) throw new Error('no value'); return { id: k, value: v, unit: 'percent' }; },
  },
  // US Bureau of Labor Statistics, unemployment rate (LNS14000000). New id only when a new month is published.
  'us-unemployment-rate': {
    title: 'US unemployment rate (%), BLS LNS14000000',
    // The BLS API allows ~25 requests/day per IP without a registration key (measured: 21 ok, then REQUEST_NOT_PROCESSED),
    // so it is polled only inside release windows. Release times from bls.gov/schedule (read 3 Dec 2026): 08:30 ET = 13:30Z.
    releases: ['2026-12-04T13:30:00Z', '2027-01-08T13:30:00Z'], // nominal publish instants (08:30 ET), used for the speed record
    windows: [['2026-12-04T13:29:55Z', '2026-12-04T13:50:00Z'], ['2027-01-08T13:29:55Z', '2027-01-08T13:50:00Z']],
    // Keyless budget (22/day): 6 polls 5 s apart from 13:30:00Z, then every 20 s (~6.5 min). With BLS_API_KEY (free, 500/day): every 2 s.
    pace: (n, keyed) => (keyed ? 2000 : n < 6 ? 5000 : 20000), dailyBudget: 22, keyedBudget: 450,
    url: 'https://api.bls.gov/publicAPI/v2/timeseries/data/LNS14000000',
    parse(buf) { const d = JSON.parse(buf).Results.series[0].data[0]; const v = Number(d.value); if (!Number.isFinite(v)) throw new Error('no value'); return { id: `${d.year}-${d.period}`, value: v, unit: 'percent' }; },
  },
};
// Per-UTC-day request budget for rate-limited sources (persisted so a restart cannot overspend).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const BF = new URL('../state/budget.json', import.meta.url);
export function spend(name, limit, now = new Date()) {
  const day = now.toISOString().slice(0, 10); let b = {}; try { b = JSON.parse(readFileSync(BF, 'utf8')); } catch {}
  if (b[name]?.day !== day) b[name] = { day, n: 0 };
  if (b[name].n >= limit) return false;
  b[name].n++; try { mkdirSync(new URL('../state/', import.meta.url), { recursive: true }); writeFileSync(BF, JSON.stringify(b)); } catch {} return true;
}
export const todayCount = (name, now = new Date()) => { try { const b = JSON.parse(readFileSync(BF, 'utf8'))[name]; return b?.day === now.toISOString().slice(0, 10) ? b.n : 0; } catch { return 0; } };
export const inWindow = (w, now = Date.now()) => (w.windows || []).some(([a, z]) => now >= Date.parse(a) && now <= Date.parse(z));
export async function fetchWatcher(name) {
  const w = WATCHERS[name]; const key = w.keyedBudget && process.env.BLS_API_KEY;
  if (w.dailyBudget && !spend(name, key ? w.keyedBudget : w.dailyBudget)) throw new Error(`${name}: daily request budget spent`);
  const t0 = Date.now(); const buf = await get(w.url, key ? { seriesid: ['LNS14000000'], registrationkey: key } : undefined);
  return { watcher: name, url: w.url, fetchedAt: new Date(t0).toISOString(), buf, ...w.parse(buf) };
}
