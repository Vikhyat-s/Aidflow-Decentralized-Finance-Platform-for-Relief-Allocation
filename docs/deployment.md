# Deployment Guide

## Requirements

- Node.js 20+
- pnpm 9+
- a Convex project
- a funded wallet on the target chain

## Environment

Start from `.env.example` and fill in:

- `VITE_CONVEX_URL`
- `VITE_CONTRACT_ADDRESS`
- `VITE_RPC_URL`
- `VITE_CHAIN_ID`
- `SITE_URL`
- `AIDFLOW_EMAIL_API_URL`
- `AIDFLOW_EMAIL_API_KEY`

## Local Deployment Flow

1. Run `pnpm install`
2. Start the local chain with `pnpm dev:chain`
3. Compile contracts with `pnpm compile`
4. Deploy locally with `pnpm deploy:local`
5. Set the deployed `VITE_CONTRACT_ADDRESS`
6. Start Convex with `pnpm dev:convex`
7. Start the app with `pnpm dev`

## Production Notes

- Deploy the contract first, then export the ABI before publishing the frontend.
- Keep secrets out of the repository. Only `.env.example` should be committed.
- If you want a complete activity trail for transactions made outside this UI, add a contract event indexer instead of relying only on client-submitted activity records.
