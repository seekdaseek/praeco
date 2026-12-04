// Saves the live /agent-guide to docs/agent-guide.md so the repo carries the same file agents read. Usage: node scripts/gen-guide.mjs [base-url]
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'https://praeco.ochinimus.app';
const r = await fetch(base + '/agent-guide'); if (!r.ok) throw new Error('HTTP ' + r.status);
writeFileSync(new URL('../docs/agent-guide.md', import.meta.url), await r.text()); console.log('wrote docs/agent-guide.md from', base);
