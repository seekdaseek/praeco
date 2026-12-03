// Registers the agent in the ERC-8004 IdentityRegistry on Sepolia; agentURI = the live agent card.
import { createPublicClient, createWalletClient, http, parseAbi, parseEventLogs } from 'viem'; import { privateKeyToAccount } from 'viem/accounts'; import { sepolia } from 'viem/chains';
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { loadEnv } from '../src/env.mjs';
const REG = '0x8004A818BFB912233c491871b3d84c89A494BD9e'; const URI = 'https://praeco.ochinimus.app/.well-known/agent-card.json';
const abi = parseAbi(['function register(string agentURI) returns (uint256 agentId)', 'event Registered(uint256 indexed agentId, string agentURI, address indexed owner)', 'function tokenURI(uint256) view returns (string)']);
const SF = new URL('../ens/state.json', import.meta.url); const st = JSON.parse(readFileSync(SF));
if (st.agentId) { console.log('already', st.agentId); process.exit(0); }
const acct = privateKeyToAccount(loadEnv().ENS_AGENT_PRIVATE_KEY); const t = http('https://ethereum-sepolia-rpc.publicnode.com');
const pub = createPublicClient({ chain: sepolia, transport: t }), w = createWalletClient({ account: acct, chain: sepolia, transport: t });
const h = await w.writeContract({ address: REG, abi, functionName: 'register', args: [URI] }); const r = await pub.waitForTransactionReceipt({ hash: h });
const ev = parseEventLogs({ abi, logs: r.logs, eventName: 'Registered' })[0];
st.agentId = ev.args.agentId.toString(); st.erc8004Tx = h; st.erc8004Registry = REG; writeFileSync(SF, JSON.stringify(st, null, 1)); console.log('agentId', st.agentId, h);
