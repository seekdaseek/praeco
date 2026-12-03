# praeco tech stack

Every item below is something the repo runs. Versions are from package.json.

## Hedera
- Hedera testnet account 0.0.10386821 (ECDSA) owned by the agent
- Hedera Consensus Service: three topics (facts 0.0.11716279, ledger 0.0.11716280, decisions 0.0.11716281), `@hashgraph/sdk` ^2.81
- Mirror node REST for reads, HashScan for every link
- x402 v2 payments in HBAR: `@x402/express`, `@x402/core`, `@x402/hedera`, `@x402/fetch` ^2.33, facilitator Blocky402 (api.testnet.blocky402.com)
- SaucerSwap V2 testnet (router 0.0.1414040, quoter 0.0.1390002) for the HBAR to USDC treasury swap

## ENS and identity
- ENSv2 on Sepolia: praeco.eth, per-account PermissionedResolver, ENSIP-25, ENSIP-26, ENSIP-31 records
- ERC-8004 IdentityRegistry on Sepolia, agentId 11523, agent card at /.well-known/agent-card.json
- `viem` ^2.58 and `ethers` ^6.17 for the ENS and Sepolia scripts

## Agent and data
- Gemini `gemini-3.5-flash-lite` proposes the treasury action; hard limits in code clamp or refuse it; deterministic fallback policy; every decision sealed on HCS
- Primary-source watchers: WSV PEGELONLINE (Kaub Rhine level), NWS (New York Central Park temperature), BLS API (US unemployment rate, keyed polling in the release window), IBGE SIDRA (Brazil IPCA, Portuguese source)

## Runtime
- Node 22, ES modules, Express 5, `node:sqlite` for the local store
- PM2 on a Hetzner VPS, named Cloudflare tunnel to praeco.ochinimus.app
- Plain HTML page, no framework, DOM built with textContent
- Tests: `node --test`, 17 tests, no network
