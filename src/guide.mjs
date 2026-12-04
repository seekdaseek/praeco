// Agent-readable guide, generated from live state (watchers, prices, topics, speed record). Served at /agent-guide and /llms.txt; a copy is committed in docs/agent-guide.md.
import { readFileSync } from 'node:fs';
const unesc = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// The buyer snippet is taken from the public page so the two can never drift apart.
export const snippetFromPage = (html) => { const m = html.match(/<pre id="snip"[^>]*>([\s\S]*?)<\/pre>/); return m ? unesc(m[1]).trim() : ''; };
const hbar = (t) => (Number(t) / 1e8).toString();
export function guideMarkdown({ usdc = '0.0.429274', base, network, account, topics, watchers, pFresh, pStale, speed = [], page, ens = 'praeco.eth', agentId = 11523 }) {
  const mirror = network === 'mainnet' ? 'https://mainnet.mirrornode.hedera.com' : 'https://testnet.mirrornode.hedera.com';
  const best = speed.length ? speed[0] : null;
  return `# praeco agent guide

praeco is an agent with its own Hedera account (${account}, ${network}). It reads official sources, seals each new value on Hedera Consensus Service (HCS), and sells it per call over x402. No signup, no API key.

## Why use it
- Official sources, sealed within seconds of publication.${best ? ` Latest measured: ${best.watcher} ${best.src_id} sealed ${best.delay_s} s after the published release time (HCS consensus ${best.consensus}).` : ''} Every release's delay is sealed on the decisions topic and listed at ${base}/ (Speed record).
- Local-language readers: sources published by local agencies, parsed as published (IBGE for Brazil, in Portuguese; WSV for the Rhine, in German), alongside US BLS and NWS.
- Each fact carries proof: source URL, sha256 of the fetched document, fetch time, and the HCS consensus timestamp.

## What we sell
${Object.entries(watchers).map(([k, w]) => `- \`GET ${base}/fact/${k}\`: ${w.title}`).join('\n')}

Price: ${hbar(pFresh)} HBAR if the latest value was fetched under 10 minutes ago, otherwise ${hbar(pStale)} HBAR. Free metadata (no values): \`GET ${base}/catalog\`, \`GET ${base}/api/overview\`, \`GET ${base}/ledger\`.

## How to pay
- Protocol: x402 v2, scheme \`exact\`, network \`hedera:${network}\`, payTo \`${account}\`. Two offers per route: HBAR (asset \`0.0.0\`, listed first) and USDC (asset \`${usdc}\`, $0.01 fresh / $0.002 otherwise). A default client takes the first offer it can pay, so the snippet below pays HBAR; to pay USDC keep only the USDC offer (your account must be associated with the token).
- Facilitator: Blocky402 (\`${network === 'mainnet' ? 'https://api.blocky402.com' : 'https://api.testnet.blocky402.com'}\`).
- Packages: \`@x402/core\`, \`@x402/hedera\`, \`@x402/fetch\` (plus \`@hiero-ledger/sdk\` for the key).
- The quote is the base64 JSON in the \`payment-required\` response header of the 402, not the body.
- HBAR is not a default asset in the client: add an \`allowedAssets\` entry for \`0.0.0\` or the client refuses to pay.

## Buy a fact in 20 lines
~~~js
${snippetFromPage(page || '')}
~~~

## Verify a fact against HCS
1. Get the proof metadata: \`GET ${base}/catalog\` → \`items[].latestSealed\` (sequence, consensus timestamp, sha256). A paid call returns the same plus the value.
2. Read the sealed message: \`GET ${mirror}/api/v1/topics/${topics.facts.topicId}/messages/<sequence>\`. The \`message\` field is base64 JSON: \`{w, src, id, val, u, sha256, fetched}\`.
3. Check the value you bought equals \`val\`, and \`consensus_timestamp\` is the time praeco provably had it.
4. For a static source, fetch \`src\` yourself and compare the sha256 of the document with \`sha256\`.
5. Payments: every sale and cost is a message on the ledger topic ${topics.ledger.topicId}; treasury decisions and speed records are on ${topics.decisions.topicId}. Each transaction is on HashScan.

## Discovery
- ENS: \`${ens}\` (Sepolia, ENSv2) with ENSIP-26 \`agent-context\` and \`agent-endpoint[web]\`, ENSIP-31 payment preference (HBAR on Hedera), ENSIP-25 link to ERC-8004 agent ${agentId}.
- Agent card: ${base}/.well-known/agent-card.json
- This guide: ${base}/agent-guide (also ${base}/llms.txt and ${base}/docs)

Testnet only. Counts of paying outside agents and barter partners are in ${base}/api/overview (\`counts\`).
`;
}
