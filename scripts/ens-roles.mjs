// ENS identity layer for praeco.eth (Sepolia, ENSv2). Run on the Mac (it holds the ENS key). Idempotent: every step reads first.
//   node scripts/ens-roles.mjs subnames   role subnames watcher/treasurer/seller.praeco.eth with ENSIP-26 records
//   node scripts/ens-roles.mjs owned      ENSIP-28 owned account: Hedera account's EVM address on chain 296, signed consent
//   node scripts/ens-roles.mjs eac        scoped runtime key: ROLE_SET_TEXT for ONE text key only; shows an allowed and a rejected write
//   node scripts/ens-roles.mjs verify     read everything back through UniversalResolverV2 (no key needed)
import { createPublicClient, createWalletClient, http, encodeFunctionData, decodeFunctionResult, namehash, parseAbi, encodeAbiParameters, decodeAbiParameters, getAddress, verifyTypedData, parseEther } from 'viem';
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts'; import { sepolia } from 'viem/chains';
import { readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs'; import { PrivateKey } from '@hashgraph/sdk'; import { loadEnv, topics } from '../src/env.mjs';
const step = process.argv[2]; const e = loadEnv(); const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const D = J('../ens/deployment-sepolia.json').contracts, st = J('../ens/state.json'), IMPL = J('../ens/PermissionedResolverImpl.json'), tp = topics();
const T = http('https://ethereum-sepolia-rpc.publicnode.com'); const pub = createPublicClient({ chain: sepolia, transport: T });
const owner = () => privateKeyToAccount(e.ENS_AGENT_PRIVATE_KEY);
const dns = (n) => '0x' + n.split('.').map((l) => l.length.toString(16).padStart(2, '0') + Buffer.from(l).toString('hex')).join('') + '00';
const prof = parseAbi(['function text(bytes32,string) view returns (string)', 'function data(bytes32,string) view returns (bytes)']);
const resolveVia = async (name, fn, args) => { const call = encodeFunctionData({ abi: prof, functionName: fn, args: [namehash(name), ...args] }); const [r] = await pub.readContract({ address: D.UniversalResolverV2.address, abi: D.UniversalResolverV2.abi, functionName: 'resolve', args: [dns(name), call] }); return decodeFunctionResult({ abi: prof, functionName: fn, data: r }); };
const send = async (w, fn, args, abi = IMPL.abi) => { const h = await w.sendTransaction({ to: st.resolverProxy, data: encodeFunctionData({ abi, functionName: fn, args }), gas: 2500000n }); const r = await pub.waitForTransactionReceipt({ hash: h }); if (r.status !== 'success') throw new Error(fn + ' reverted ' + h); return h; };
const BASE = 'https://praeco.ochinimus.app';
const ROLES = {
  watcher: { endpoint: { 'agent-endpoint[web]': BASE + '/' }, text: 'Watcher: polls official sources (Kaub gauge, NYC Central Park, BLS, Brazil IBGE), seals each new value on the facts HCS topic with the document sha256 and fetch time, and records the publish-to-seal delay on the decisions topic.', topic: 'facts', extra: { 'sources': 'kaub-rhine-level,nyc-central-park-temp,us-unemployment-rate,brazil-ipca-monthly' } },
  treasurer: { endpoint: { 'agent-endpoint[web]': BASE + '/' }, text: 'Treasurer: proposes HBAR to USDC swaps on SaucerSwap through a model (Rhizo, paid per call, Gemini fallback). Code clamps every proposal: keep 900 HBAR, 1 to 5 HBAR per swap, 3 swaps per rolling 24 h, 30 min cooldown, 2% slippage. Every decision is sealed on the decisions HCS topic.', topic: 'decisions', extra: { 'limits': 'keep=900 HBAR;min=1;max=5;perDay=3;cooldown=30min;slippage=2%' } },
  seller: { endpoint: { 'agent-endpoint[web]': BASE + '/catalog', 'agent-endpoint[docs]': BASE + '/agent-guide.md' }, text: 'Seller: sells each sealed fact per call over x402 (HBAR first, USDC offered) through the Blocky402 facilitator, and books every sale and cost on the ledger HCS topic with the payer relationship (own, reciprocal, outside).', topic: 'ledger', extra: { 'price': '0.05 HBAR fresh (<10 min), 0.01 HBAR stale' } },
};
const hederaId = e.HEDERA_ACCOUNT_ID;
if (step === 'subnames') {
  const w = createWalletClient({ account: owner(), chain: sepolia, transport: T });
  for (const [role, c] of Object.entries(ROLES)) {
    const name = `${role}.${st.name}`, node = namehash(name);
    const ctx = JSON.stringify({ role, summary: c.text, parent: st.name, hedera: { network: e.HEDERA_NETWORK, account: hederaId, topic: tp[c.topic].topicId, topicName: c.topic }, ...c.extra });
    const recs = { 'agent-context': ctx, description: `praeco ${role}: ${c.text.split(':')[0]} role`, url: BASE, 'hedera-account': hederaId, 'hedera-topic': tp[c.topic].topicId, ...c.endpoint };
    for (const [k, v] of Object.entries(recs)) {
      if ((await resolveVia(name, 'text', [k]).catch(() => '')) === v) { console.log('ok  ', name, k); continue; }
      console.log('set ', name, k, await send(w, 'setText', [node, k, v]));
    }
  }
}
if (step === 'owned') {
  const w = createWalletClient({ account: owner(), chain: sepolia, transport: T }); const name = st.name, node = namehash(name);
  const hk = PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY); const acct = privateKeyToAccount('0x' + Buffer.from(hk.toBytesRaw()).toString('hex'));
  const evm = (await (await fetch('https://testnet.mirrornode.hedera.com/api/v1/accounts/' + hederaId)).json()).evm_address;
  if (getAddress(evm) !== acct.address) throw new Error('Hedera key does not match the account EVM address; refusing to sign');
  const chainId = e.HEDERA_NETWORK === 'mainnet' ? 295 : 296; const expiresAt = BigInt(Math.floor(Date.now() / 1000) + 365 * 86400);
  const domain = { name: 'ENS Name Owned Accounts', version: '1', chainId: 11155111 };
  const types = { Consent: [{ name: 'node', type: 'bytes32' }, { name: 'accountChainId', type: 'uint256' }, { name: 'account', type: 'address' }, { name: 'expiresAt', type: 'uint256' }] };
  const message = { node, accountChainId: BigInt(chainId), account: acct.address, expiresAt };
  const signature = await acct.signTypedData({ domain, types, primaryType: 'Consent', message }); // signed by the HEDERA account's own key
  const listKey = `accounts[${chainId}]`, proofKey = `accounts[${chainId}][${acct.address.toLowerCase()}]`;
  const list = encodeAbiParameters([{ type: 'address' }], [acct.address]); const proof = encodeAbiParameters([{ type: 'uint256' }, { type: 'bytes' }], [expiresAt, signature]);
  console.log('set', listKey, await send(w, 'setData', [node, listKey, list])); console.log('set', proofKey, await send(w, 'setData', [node, proofKey, proof]));
  console.log('set', 'accounts-chains', await send(w, 'setData', [node, 'accounts-chains', encodeAbiParameters([{ type: 'uint256' }], [BigInt(chainId)])]));
}
if (step === 'eac') {
  const f = new URL('../ens/runtime.key', import.meta.url); let rk;
  if (existsSync(f)) rk = readFileSync(f, 'utf8').trim(); else { rk = generatePrivateKey(); writeFileSync(f, rk + '\n'); chmodSync(f, 0o600); }
  const rt = privateKeyToAccount(rk), ow = owner(); const name = st.name, node = namehash(name), KEY = 'latest-fact';
  console.log('runtime key address', rt.address, '(key in ens/runtime.key, mode 600, gitignored)');
  const wo = createWalletClient({ account: ow, chain: sepolia, transport: T }), wr = createWalletClient({ account: rt, chain: sepolia, transport: T });
  if ((await pub.getBalance({ address: rt.address })) < parseEther('0.003')) { const h = await wo.sendTransaction({ to: rt.address, value: parseEther('0.005') }); await pub.waitForTransactionReceipt({ hash: h }); console.log('funded runtime key', h); }
  console.log('grant ROLE_SET_TEXT on key', KEY, await send(wo, 'authorizeTextRoles', [dns(name), KEY, rt.address, true]));
  console.log('ALLOWED  runtime setText latest-fact ->', await send(wr, 'setText', [node, KEY, 'eac-test ' + new Date().toISOString()]));
  try { await pub.simulateContract({ account: rt, address: st.resolverProxy, abi: IMPL.abi, functionName: 'setText', args: [node, 'description', 'hijack'] }); console.log('REJECTED? NO: simulation passed'); }
  catch (x) { console.log('REJECTED runtime setText description ->', (x.shortMessage || x.message).split('\n')[0]); }
  try { await pub.simulateContract({ account: rt, address: st.resolverProxy, abi: IMPL.abi, functionName: 'setData', args: [node, 'accounts[296]', '0x'] }); console.log('REJECTED? NO'); } catch (x) { console.log('REJECTED runtime setData accounts[296] ->', (x.shortMessage || x.message).split('\n')[0]); }
  console.log('runtime has root SET_TEXT?', await pub.readContract({ address: st.resolverProxy, abi: IMPL.abi, functionName: 'hasRootRoles', args: [1n << 4n, rt.address] }));
}
if (step === 'verify') {
  for (const role of Object.keys(ROLES)) { const n = `${role}.${st.name}`; console.log(n, 'agent-endpoint[web] =', await resolveVia(n, 'text', ['agent-endpoint[web]']).catch((x) => 'ERR ' + x.shortMessage), '| hedera-topic =', await resolveVia(n, 'text', ['hedera-topic']).catch(() => 'ERR')); }
  const hk = PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY); const acct = privateKeyToAccount('0x' + Buffer.from(hk.toBytesRaw()).toString('hex')); const chainId = 296;
  const list = await resolveVia(st.name, 'data', [`accounts[${chainId}]`]); const [a0] = decodeAbiParameters([{ type: 'address' }], list); const pr = await resolveVia(st.name, 'data', [`accounts[${chainId}][${a0.toLowerCase()}]`]);
  const [expiresAt, signature] = decodeAbiParameters([{ type: 'uint256' }, { type: 'bytes' }], pr);
  const ok = await verifyTypedData({ address: a0, domain: { name: 'ENS Name Owned Accounts', version: '1', chainId: 11155111 }, types: { Consent: [{ name: 'node', type: 'bytes32' }, { name: 'accountChainId', type: 'uint256' }, { name: 'account', type: 'address' }, { name: 'expiresAt', type: 'uint256' }] }, primaryType: 'Consent', message: { node: namehash(st.name), accountChainId: BigInt(chainId), account: a0, expiresAt }, signature });
  console.log(`ENSIP-28 ${st.name} accounts[${chainId}] = ${a0}; consent signature valid: ${ok}; expires ${new Date(Number(expiresAt) * 1000).toISOString()}; matches Hedera key address: ${a0 === acct.address}`);
}
