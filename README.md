# AidFlow - Decentralized Finance Platform for Relief Allocation

AidFlow started as a transparent funding flow for relief cases where donors want something better than a spreadsheet and a promise. Requests are created on-chain, donations go into the contract, and the app only adds the off-chain pieces that make the workflow usable: sign-in, review notes, and a readable activity trail.

## What It Does

The flow is simple on purpose. Someone opens a request, an admin reviews it, donors fund it from a wallet, and the disbursement happens from the contract. The project is less about market modelling and more about proving that a relief allocation flow can stay visible from request to payout.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS + shadcn/ui
- Solidity + Hardhat + ethers.js
- Convex for auth, review metadata, and activity indexing

## Architecture

- The contract holds the real request status, target amount, raised amount, and disbursement flow.
- The frontend reads request data through a small typed blockchain service instead of calling `ethers.Contract` all over the UI.
- Convex is used for sign-in, admin review notes, and activity records keyed by `chainRequestId`.

Additional details:

- [Architecture Notes](./docs/architecture.md)
- [Deployment Guide](./docs/deployment.md)

## Repository Layout

```text
contracts/          Solidity contracts
scripts/            Deployment and ABI export helpers
src/config/         Environment parsing and runtime config
src/features/       Domain types, mappers, analytics, formatters
src/services/       Blockchain access layer
src/convex/         Convex schema, queries, and mutations
test/               Hardhat contract tests
docs/               Project and deployment documentation
```

## Local Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

Copy `.env.example` to `.env` and set:

- `VITE_CONVEX_URL`
- `VITE_CONTRACT_ADDRESS`
- `VITE_RPC_URL`
- `VITE_CHAIN_ID`
- `SITE_URL`
- `AIDFLOW_EMAIL_API_URL`
- `AIDFLOW_EMAIL_API_KEY`

### 3. Start a local blockchain

```bash
pnpm dev:chain
```

### 4. Compile contracts and export ABI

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

## Scripts

- `pnpm dev` starts the Vite frontend
- `pnpm dev:chain` starts a local Hardhat node
- `pnpm dev:convex` starts Convex locally
- `pnpm compile` compiles Solidity and exports the ABI to `src/abi`
- `pnpm test:contracts` runs Hardhat tests
- `pnpm test:unit` runs Vitest unit tests
- `pnpm lint` runs ESLint
- `pnpm build` runs the production frontend build

## Notes

- Activity history currently records transactions made through this app. If someone interacts with the contract directly from another frontend or script, the on-chain state is still correct, but the Convex timeline will not automatically pick that up yet.
- Review notes are operational data for admins. They help with moderation, but they are not enforced by the smart contract itself.

## License

MIT
