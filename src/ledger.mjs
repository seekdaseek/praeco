// Costs go to the costs table and to the ledger HCS topic (sales are recorded in app.mjs).
import { addCost } from './store.mjs';
import { submit as hcsSubmit } from './seal.mjs';
export async function recordCost(c, submit = hcsSubmit) {
  addCost(c);
  await submit('ledger', { v: 1, t: 'cost', kind: c.kind, amt: String(c.amount), a: c.asset, tx: c.tx || null, note: (c.note || '').slice(0, 160), at: new Date().toISOString() });
}
