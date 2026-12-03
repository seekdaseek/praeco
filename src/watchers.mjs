// Three primary-source watchers. Each fetch returns the raw document bytes (hashed for sealing) plus the parsed value.
// Deterministic parsing only; no model calls.
const UA = { 'user-agent': 'praeco/0.1 (primary-source watcher)' };
async function get(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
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
  // US Bureau of Labor Statistics, unemployment rate (LNS14000000). New id only when a new month is published.
  'us-unemployment-rate': {
    title: 'US unemployment rate (%), BLS LNS14000000', everyMs: 5 * 60e3,
    url: 'https://api.bls.gov/publicAPI/v2/timeseries/data/LNS14000000',
    parse(buf) { const d = JSON.parse(buf).Results.series[0].data[0]; const v = Number(d.value); if (!Number.isFinite(v)) throw new Error('no value'); return { id: `${d.year}-${d.period}`, value: v, unit: 'percent' }; },
  },
};
export async function fetchWatcher(name) {
  const w = WATCHERS[name]; const t0 = Date.now(); const buf = await get(w.url);
  return { watcher: name, url: w.url, fetchedAt: new Date(t0).toISOString(), buf, ...w.parse(buf) };
}
