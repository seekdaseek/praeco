import { createHash } from 'node:crypto';
import { Client, PrivateKey, TopicMessageSubmitTransaction } from '@hashgraph/sdk';
import { loadEnv, topics } from './env.mjs';
export const sha256 = (b) => createHash('sha256').update(b).digest('hex');
let _c;
function client() {
  if (_c) return _c; const e = loadEnv();
  _c = { c: Client.forName(e.HEDERA_NETWORK).setOperator(e.HEDERA_ACCOUNT_ID, PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY.replace(/^0x/, ''))), net: e.HEDERA_NETWORK };
  return _c;
}
export async function submit(topicName, obj) {
  const msg = JSON.stringify(obj); if (Buffer.byteLength(msg) > 1000) throw new Error('HCS message over 1000 bytes');
  const { c } = client();
  const tx = await new TopicMessageSubmitTransaction().setTopicId(topics()[topicName].topicId).setMessage(msg).execute(c);
  const rc = await tx.getReceipt(c);
  return { txId: tx.transactionId.toString(), seq: Number(rc.topicSequenceNumber) };
}
// The sealed record: source URL, value, sha256 of the fetched document, fetch timestamp. The HCS consensus timestamp is added by the network.
export const factMessage = (f) => ({ v: 1, w: f.watcher, src: f.url, id: f.id, val: f.value, u: f.unit, sha256: sha256(f.buf), fetched: f.fetchedAt });
export const sealFact = (f) => submit('facts', factMessage(f));
export async function consensusTimestamp(topicId, seq, net) {
  const base = net === 'mainnet' ? 'https://mainnet.mirrornode.hedera.com' : 'https://testnet.mirrornode.hedera.com';
  const r = await fetch(`${base}/api/v1/topics/${topicId}/messages/${seq}`); if (!r.ok) return null;
  return (await r.json()).consensus_timestamp;
}
