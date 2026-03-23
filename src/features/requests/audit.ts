import type {
  ContractTransactionResult,
  ReliefRequest,
  RequestActivityAction,
} from "@/features/requests/types";

export function buildRequestSnapshot(
  request: ReliefRequest,
  transaction: Pick<ContractTransactionResult, "txHash" | "blockNumber">,
) {
  return {
    chainRequestId: request.chainRequestId,
    requester: request.requester,
    createdTxHash: transaction.txHash,
    createdBlockNumber: transaction.blockNumber,
    lastSyncedBlockNumber: transaction.blockNumber,
    lastSyncedAt: Math.floor(Date.now() / 1000),
    lastKnownStatus: request.status,
    severity: request.severity,
    targetAmountWei: request.targetAmountWei,
    createdAt: request.createdAt,
  };
}

export function buildRequestActivity(
  request: ReliefRequest,
  action: RequestActivityAction,
  actor: string,
  transaction: Pick<ContractTransactionResult, "txHash" | "blockNumber">,
  options?: {
    amountWei?: string;
    summary?: string;
  },
) {
  return {
    chainRequestId: request.chainRequestId,
    action,
    actor,
    txHash: transaction.txHash,
    blockNumber: transaction.blockNumber,
    status: request.status,
    createdAt: Math.floor(Date.now() / 1000),
    amountWei: options?.amountWei,
    summary: options?.summary,
  };
}
