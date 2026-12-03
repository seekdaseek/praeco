// Creates the three HCS topics (facts, ledger, decisions) on the configured network.
import { Client, PrivateKey, TopicCreateTransaction } from '@hashgraph/sdk';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.env','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1).trim()]));
const key = PrivateKey.fromStringECDSA(env.HEDERA_PRIVATE_KEY.replace(/^0x/,''));
const client = Client.forName(env.HEDERA_NETWORK).setOperator(env.HEDERA_ACCOUNT_ID, key);
if (existsSync('topics.json')) { console.log('topics.json exists, refusing to recreate'); process.exit(1); }
const out = {};
for (const [name, memo] of [['facts','praeco facts: sealed primary-source values'],['ledger','praeco ledger: revenue and cost'],['decisions','praeco decisions: treasury actions']]) {
  const r = await new TopicCreateTransaction().setTopicMemo(memo).setSubmitKey(key.publicKey).execute(client);
  const rc = await r.getReceipt(client);
  out[name] = { topicId: rc.topicId.toString(), txId: r.transactionId.toString() };
  console.log(name, out[name].topicId, out[name].txId);
}
out.network = env.HEDERA_NETWORK; out.account = env.HEDERA_ACCOUNT_ID;
writeFileSync('topics.json', JSON.stringify(out,null,2)+'\n');
client.close();
