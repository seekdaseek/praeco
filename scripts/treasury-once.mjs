import { runTreasury } from '../src/treasury.mjs';
const d = await runTreasury({ dryRun: process.argv.includes('--dry') });
console.log(JSON.stringify(d, null, 1)); process.exit(0);
