# AidFlow

AidFlow is a relief-funding dApp built around a simple constraint: if money is raised for a case, the request, funding, and payout trail should be visible without trusting a spreadsheet or a private ops inbox.

The contract owns request state and fund movement. The web app handles the parts that make the workflow usable in practice: wallet connections, review notes, and an activity timeline tied back to the on-chain request id.

## Product Flow

1. A relief request is created on-chain.
2. An operator reviews the request and records notes off-chain.
3. Donors fund the request directly from a wallet.
4. Funds are disbursed from the contract.
5. The request page keeps the operational context in one place: status, progress, notes, and transaction history.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS + shadcn/ui primitives
- Solidity + Hardhat + ethers.js
- Convex for auth, review notes, and request activity records

## What Lives Where

- `contracts/` contains the Solidity contract and the on-chain request lifecycle.
- `src/services/blockchain/` wraps all contract reads and writes behind a typed service layer.
- `src/features/requests/` contains request types, mappers, formatters, analytics, and audit helpers.
- `src/convex/` stores review metadata and request activity keyed by `chainRequestId`.
- `test/` contains contract tests.

More detail:

- [Architecture Notes](./docs/architecture.md)
- [Deployment Guide](./docs/deployment.md)

## Local Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Create your environment file

Copy `.env.example` to `.env` and set the values you need for local development:

- `VITE_CONVEX_URL`
- `VITE_CONTRACT_ADDRESS`
- `VITE_RPC_URL`
- `VITE_CHAIN_ID`
- `SITE_URL`
- `AIDFLOW_EMAIL_API_URL`
- `AIDFLOW_EMAIL_API_KEY`

### 3. Start the local chain

```bash
pnpm dev:chain
```

### 4. Compile the contract and export the ABI

```bash
pnpm compile
```

### 5. Deploy locally

```bash
pnpm deploy:local
```

### 6. Start Convex and the frontend

```bash
pnpm dev:convex
pnpm dev
```

## Useful Commands

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`

## Current Tradeoffs

- The activity feed only knows about transactions initiated through this app. Direct contract interactions from another frontend or script will still update on-chain state, but they will not show up in Convex until an event indexer is added.
- Review notes help operators work through a request queue, but they are not contract-enforced policy.

## License

MIT
