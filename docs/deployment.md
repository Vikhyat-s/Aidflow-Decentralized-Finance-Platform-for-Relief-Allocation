# Deployment Guide

## Before You Start

- Node.js 20+
- pnpm 9+
- A Convex project
- A funded wallet for the target chain

## Environment

Use `.env.example` as the base file for both the frontend and Convex/server-side values.

You will need at least:

- `VITE_CONVEX_URL`
- `VITE_CONTRACT_ADDRESS`
- `VITE_RPC_URL`
- `VITE_CHAIN_ID`
- `SITE_URL`
- `AIDFLOW_EMAIL_API_URL`
- `AIDFLOW_EMAIL_API_KEY`

## Local Flow

1. Run `pnpm install`
2. Start `pnpm dev:chain`
3. Run `pnpm compile`
4. Deploy with `pnpm deploy:local`
5. Update `VITE_CONTRACT_ADDRESS`
6. Start `pnpm dev:convex`
7. Start `pnpm dev`

## Production Notes

- Deploy the contract first and export the ABI before shipping the frontend.
- Keep secrets out of the repo; only `.env.example` should be committed.
- If you want a full activity feed for transactions executed outside this UI, add a contract event indexer instead of relying on client-submitted activity records.
