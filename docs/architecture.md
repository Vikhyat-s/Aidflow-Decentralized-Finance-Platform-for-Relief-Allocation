# Architecture Notes

## Core Split

- The Solidity contract owns the request lifecycle, funding totals, and disbursement path.
- The React app reads requests through `src/services/blockchain/reliefFund.ts` and keeps the UI logic in `src/features/requests`.
- Convex only keeps the extra operational context that makes the app usable: sign-in, review notes, and activity entries.

## Frontend Structure

- `src/config`: validated environment access
- `src/features/requests`: request types, enum mappers, ETH/wei formatting, analytics helpers
- `src/services/blockchain`: all `ethers` interaction
- `src/pages`: thin view containers that call services and render domain data

## Contract Behavior

- Requests move through `Pending -> Approved -> Funded -> Completed`, with `Rejected` as a terminal rejection state.
- Donations are capped at the remaining funding requirement to avoid accidental overfunding.
- Disbursement supports approved partially funded requests as well as fully funded requests.
- Ownership and reentrancy protection come from OpenZeppelin.
