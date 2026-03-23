# Architecture Notes

AidFlow is split around one rule: money and lifecycle state belong on-chain; operational context belongs off-chain.

## On-Chain Responsibilities

The Solidity contract owns:

- request creation
- status transitions
- funding totals
- disbursement rules
- admin-only review actions

If the app and the contract ever disagree, the contract wins.

## Off-Chain Responsibilities

Convex is only used for the data that makes the workflow practical but does not need to be enforced on-chain:

- sign-in
- review notes
- activity records keyed by `chainRequestId`
- lightweight request metadata for the dashboard experience

## Frontend Structure

- `src/config`: validated environment loading
- `src/services/blockchain`: contract reads and writes
- `src/features/requests`: domain types, mappers, formatting, analytics, and audit helpers
- `src/pages`: page-level containers that orchestrate data and render UI

## Request Lifecycle

Requests move through `Pending -> Approved -> Funded -> Completed`, with `Rejected` as a terminal state.

Important behavior:

- donations are capped at the remaining amount so a request cannot be overfunded by mistake
- approved requests can still be disbursed before the target is fully met if the operator decides that is the right outcome
- ownership and reentrancy protection come from OpenZeppelin
