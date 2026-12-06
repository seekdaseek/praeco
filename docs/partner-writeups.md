# Partner write-ups (draft for the ETHGlobal form)

Links use the final public URL (https://github.com/seekdaseek/praeco/blob/main/...). The repo is private until Dec 6 after the audit, so they work only once it is public. Line numbers re-checked against the audited commit on 6 Dec 2026; src/ and scripts/ must not change after that, or re-check them. Ratings are the author's to give; fields marked [AUTHOR] are his.

## Hedera (Most Profitable Agent + Smartest DeFi Agent, one partner)

How we used it:
- Agent account 0.0.10386821 earns and spends. Revenue comes from x402 payments in HBAR, settled through Blocky402: [src/app.mjs:24-30](https://github.com/seekdaseek/praeco/blob/main/src/app.mjs#L24-L30). The sale is booked in SQLite and on the ledger topic after settlement: [src/app.mjs:29](https://github.com/seekdaseek/praeco/blob/main/src/app.mjs#L29).
- Three HCS topics: facts, ledger, decisions. Sealing a fact (source URL, value, sha256 of the fetched document, fetch time): [src/seal.mjs:19-20](https://github.com/seekdaseek/praeco/blob/main/src/seal.mjs#L19-L20), submit at [src/seal.mjs:11](https://github.com/seekdaseek/praeco/blob/main/src/seal.mjs#L11). The consensus timestamp is read back at [src/seal.mjs:21](https://github.com/seekdaseek/praeco/blob/main/src/seal.mjs#L21).
- Adaptive price (0.05 HBAR fresh, 0.01 stale): [src/app.mjs:13](https://github.com/seekdaseek/praeco/blob/main/src/app.mjs#L13).
- Own wallets are excluded from revenue: [src/app.mjs:22](https://github.com/seekdaseek/praeco/blob/main/src/app.mjs#L22) (own / reciprocal / outside are labelled and counted separately). Outside payers so far: 0 (6 Dec 2026, mid-day: 12 paid calls, 11 from the author's own QA wallet, 1 reciprocal barter with Spread). We do not claim outside revenue.
- Cost side: every paid input is booked on the ledger with its HashScan tx: one Spread signal (0.01 HBAR) and Rhizo inference calls (about 0.065 HBAR each), through the seller allowlist and per-call cap in [src/inputs.mjs:33](https://github.com/seekdaseek/praeco/blob/main/src/inputs.mjs#L33), and fallback model tokens at [src/treasury.mjs:101](https://github.com/seekdaseek/praeco/blob/main/src/treasury.mjs#L101).
- DeFi: a model proposes, code enforces: Rhizo is asked first and paid per call over x402 ([src/treasury.mjs:61](https://github.com/seekdaseek/praeco/blob/main/src/treasury.mjs#L61)), Gemini is the fallback: limits at [src/treasury.mjs:11](https://github.com/seekdaseek/praeco/blob/main/src/treasury.mjs#L11), enforcement at [src/treasury.mjs:15](https://github.com/seekdaseek/praeco/blob/main/src/treasury.mjs#L15), prompt (public numbers only) at [src/treasury.mjs:37](https://github.com/seekdaseek/praeco/blob/main/src/treasury.mjs#L37), deterministic fallback at [src/treasury.mjs:29](https://github.com/seekdaseek/praeco/blob/main/src/treasury.mjs#L29). The swap goes through SaucerSwap V2 (multicall of exactInput and refundETH): [src/saucer.mjs:27](https://github.com/seekdaseek/praeco/blob/main/src/saucer.mjs#L27). Decision 3 (src=model, 5 HBAR) is on the decisions topic, tx 0.0.10386821@1796321678.186419634. Decision 11 is a Rhizo-paid model swap (4 HBAR, tx 0.0.10386821@1796435984.755475941), decision 12 a hold after Rhizo returned HTTP 502 and Gemini answered.
- Timed sources: the BLS watcher polls every 2 s in the release window: [src/watchers.mjs:35](https://github.com/seekdaseek/praeco/blob/main/src/watchers.mjs#L35), [src/watchers.mjs:50](https://github.com/seekdaseek/praeco/blob/main/src/watchers.mjs#L50).

Feedback (all from what we hit):
- x402 on Hedera: the client's default spend controls do not include HBAR, so the first paid call fails until you add an allowedAssets entry for asset 0.0.0. The 20-line snippet on the page needed this; it is not in the quick start we found.
- SaucerSwap swap: the recipient must be the EVM alias. The long-zero form reverts with INVALID_ALIAS_KEY.
- Blocky402 testnet works well; the one live third-party Hedera seller we found (demo shop) needs a transferExecutor contract authorisation whose format we could not find, so we could not buy a paid input from it.
- HCS messages are limited to 1000 bytes, which fits a fact but forces short field names.
- Mirror node contracts/call made quoting from SaucerSwap easy without a signed query.
Rating: [AUTHOR]. Comments: [AUTHOR].

## ENS (Best Integration of AI Agents with ENSv2)

How we used it:
- praeco.eth registered on the ENSv2 Sepolia deployment (commit, wait, register, paid in the deployment's mintable test USDC): [scripts/ens-register.mjs:23-25](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-register.mjs#L23-L25).
- The shared public resolver refuses ENSv2 names, so we deployed a per-account PermissionedResolver through the VerifiableFactory and set it on the name: [scripts/ens-resolver.mjs](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-resolver.mjs).
- Records set on the name: ENSIP-26 agent-context and agent-endpoint[web], ENSIP-25 agent-registration[<registry>][11523], ENSIP-31 payment-preference (HBAR on Hedera, ERC-7930 encoded), addr for Ethereum and for Hedera: [scripts/ens-records.mjs:15-21](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-records.mjs#L15-L21).
- Resolution check through UniversalResolverV2: [scripts/ens-verify.mjs:8](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-verify.mjs#L8).
- The name is linked to an ERC-8004 identity (agentId 11523) whose card is served by the live site: [scripts/erc8004-register.mjs:10](https://github.com/seekdaseek/praeco/blob/main/scripts/erc8004-register.mjs#L10), [src/app.mjs:48](https://github.com/seekdaseek/praeco/blob/main/src/app.mjs#L48).
- Role subnames watcher/treasurer/seller.praeco.eth with ENSIP-26 records: [scripts/ens-roles.mjs:24-35](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-roles.mjs#L24-L35). ENSIP-28 owned account for the Hedera account (EVM address on chain 296, consent signed with the Hedera key): [scripts/ens-roles.mjs:36-50](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-roles.mjs#L36-L50). Enhanced Access Control: a runtime key limited to one text key, with a rejected write on-chain: [scripts/ens-roles.mjs:51-64](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-roles.mjs#L51-L64). Read-back of all of it: [scripts/ens-roles.mjs:65](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-roles.mjs#L65). What EAC does not guarantee is written in the README.
- Buyers get subnames under buyers.praeco.eth (spread.buyers.praeco.eth, relationship=swap): [scripts/ens-buyer.mjs](https://github.com/seekdaseek/praeco/blob/main/scripts/ens-buyer.mjs#L1).
- Live demo: https://praeco.ochinimus.app (page links the ENS name, agent card and catalog). Registration tx 0xcaa9684a1411295db72c4b8a7b08da6d3104c5633566c32e22b1d99b5a87a758.

Feedback (from what we hit):
- The resolver step was the surprise: the registrar accepts a resolver, but the shared PublicResolverV2 refused our name (canModifyName false). We found the per-account PermissionedResolver by reading the contracts-v2 source (we did not look for a doc page that covers it).
- Batch multicall on the PermissionedResolver reverted for us; individual transactions worked. The first write needs a high gas limit (800k ran out, 2.5M worked).
- Registration fee is paid in a mintable test USDC, which is convenient for agents once you know it.
- ENSIP-31 payment-preference needs ERC-7930 encoding; there was no helper, we wrote one (scripts/ens-records.mjs:11).
Rating: [AUTHOR]. Comments: [AUTHOR].
