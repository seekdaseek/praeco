import { WATCHERS } from '../src/watchers.mjs'; import { tick } from '../src/tick.mjs';
for (const n of Object.keys(WATCHERS)) console.log(JSON.stringify(await tick(n).catch((e) => ({ name: n, status: 'error', error: e.message }))));
await new Promise((r) => setTimeout(r, 8000)); process.exit(0);
