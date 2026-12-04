// Associates the agent account with the Hedera testnet USDC token (0.0.429274, the one Blocky402 sellers such as Rhizo list) so USDC payments can land.
import { Client, PrivateKey, TokenAssociateTransaction } from '@hashgraph/sdk'; import { loadEnv } from '../src/env.mjs';
const e = loadEnv(); const TOKEN = process.argv[2] || '0.0.429274';
const c = Client.forTestnet().setOperator(e.HEDERA_ACCOUNT_ID, PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY.replace(/^0x/, '')));
const have = (await (await fetch(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${e.HEDERA_ACCOUNT_ID}/tokens?token.id=${TOKEN}`)).json()).tokens || [];
if (have.length) { console.log('already associated', TOKEN); process.exit(0); }
const tx = await new TokenAssociateTransaction().setAccountId(e.HEDERA_ACCOUNT_ID).setTokenIds([TOKEN]).execute(c);
const rc = await tx.getReceipt(c); console.log('associate', TOKEN, rc.status.toString(), tx.transactionId.toString()); process.exit(0);
