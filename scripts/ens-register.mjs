// Registers LABEL.eth on the ENSv2 Sepolia deployment with the agent EOA (commit, wait, register; fee paid in the deployment's mintable test USDC).
import { createPublicClient, createWalletClient, http, parseAbi, toHex, zeroAddress, zeroHash } from 'viem';
import { privateKeyToAccount } from 'viem/accounts'; import { sepolia } from 'viem/chains';
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { randomBytes } from 'node:crypto';
import { loadEnv } from '../src/env.mjs';
const e = loadEnv(); const D = JSON.parse(readFileSync(new URL('../ens/deployment-sepolia.json', import.meta.url))).contracts;
const LABEL = process.argv[2] || 'praeco'; const DUR = 31536000n; const SF = new URL('../ens/state.json', import.meta.url);
const st = existsSync(SF) ? JSON.parse(readFileSync(SF)) : {};
const acct = privateKeyToAccount(e.ENS_AGENT_PRIVATE_KEY);
const pub = createPublicClient({ chain: sepolia, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
const w = createWalletClient({ account: acct, chain: sepolia, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
const reg = D.ETHRegistrar, usdc = D.MockUSDC, resolver = D.PublicResolverV2.address;
const send = async (p) => { const h = await w.writeContract(p); const r = await pub.waitForTransactionReceipt({ hash: h }); if (r.status !== 'success') throw new Error('tx failed ' + h); return h; };
if (!(await pub.readContract({ address: reg.address, abi: reg.abi, functionName: 'isAvailable', args: [LABEL] })) && !st.registerTx) throw new Error(LABEL + '.eth not available');
if (!st.registerTx) {
  const price = await pub.readContract({ address: reg.address, abi: reg.abi, functionName: 'getRegisterPrice', args: [LABEL, DUR, usdc.address] }); const need = Array.isArray(price) ? price[0] : price;
  const bal = await pub.readContract({ address: usdc.address, abi: usdc.abi, functionName: 'balanceOf', args: [acct.address] });
  if (bal < need * 2n) st.mintTx = await send({ address: usdc.address, abi: usdc.abi, functionName: 'mint', args: [acct.address, need * 4n] });
  st.approveTx = await send({ address: usdc.address, abi: usdc.abi, functionName: 'approve', args: [reg.address, need * 2n] });
  st.secret = st.secret || toHex(randomBytes(32));
  const args = [LABEL, acct.address, st.secret, zeroAddress, resolver, DUR, zeroHash];
  const c = await pub.readContract({ address: reg.address, abi: reg.abi, functionName: 'makeCommitment', args });
  st.commitTx = await send({ address: reg.address, abi: reg.abi, functionName: 'commit', args: [c] }); writeFileSync(SF, JSON.stringify(st, null, 1));
  console.log('committed', st.commitTx, 'waiting 70 s'); await new Promise((r) => setTimeout(r, 70000));
  st.registerTx = await send({ address: reg.address, abi: reg.abi, functionName: 'register', args: [LABEL, acct.address, st.secret, zeroAddress, resolver, DUR, usdc.address, zeroHash] });
  st.name = LABEL + '.eth'; st.owner = acct.address; st.price = need.toString(); writeFileSync(SF, JSON.stringify(st, null, 1));
}
console.log('registered', st.name, st.registerTx);
