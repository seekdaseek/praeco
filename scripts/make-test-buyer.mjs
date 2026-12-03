// Creates a testnet-only QA buyer account (NOT counted as revenue) funded from the operator; key appended to .env.
import { Client, PrivateKey, AccountCreateTransaction, Hbar } from '@hashgraph/sdk';
import { appendFileSync } from 'node:fs'; import { loadEnv } from '../src/env.mjs';
const e = loadEnv(); if (e.HEDERA_NETWORK !== 'testnet') throw new Error('testnet only');
if (e.QA_BUYER_ID) { console.log('exists', e.QA_BUYER_ID); process.exit(0); }
const c = Client.forTestnet().setOperator(e.HEDERA_ACCOUNT_ID, PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY.replace(/^0x/, '')));
const k = PrivateKey.generateECDSA();
const r = await new AccountCreateTransaction().setKeyWithoutAlias(k.publicKey).setInitialBalance(new Hbar(3)).execute(c);
const id = (await r.getReceipt(c)).accountId.toString();
appendFileSync(new URL('../.env', import.meta.url), `QA_BUYER_ID=${id}\nQA_BUYER_KEY=${k.toStringRaw()}\n`);
console.log('QA buyer', id); process.exit(0);
