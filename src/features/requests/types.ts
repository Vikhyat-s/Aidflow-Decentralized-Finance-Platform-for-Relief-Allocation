import type { TransactionReceipt } from "ethers";

export const REQUEST_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Funded",
  "Completed",
] as const;

export const SEVERITY_LEVELS = ["Low", "Medium", "High", "Critical"] as const;

export const REQUEST_ACTIVITY_ACTIONS = [
  "REQUEST_CREATED",
  "REQUEST_APPROVED",
  "REQUEST_REJECTED",
  "DONATION_RECEIVED",
  "FUNDS_DISBURSED",
] as const;

export const REVIEW_RECOMMENDATIONS = [
  "needs_review",
  "approve",
  "reject",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type Severity = (typeof SEVERITY_LEVELS)[number];
export type RequestActivityAction = (typeof REQUEST_ACTIVITY_ACTIONS)[number];
export type ReviewRecommendation = (typeof REVIEW_RECOMMENDATIONS)[number];
export type TransactionState =
  | "idle"
  | "awaiting_signature"
  | "submitted"
  | "confirmed"
  | "failed";

export interface ReliefRequest {
  chainRequestId: number;
  requester: string;
  title: string;
  description: string;
  location: string;
  severity: Severity;
  targetAmountWei: string;
  raisedAmountWei: string;
  status: RequestStatus;
  createdAt: number;
  evidenceHash: string;
}

export interface RequestAnalytics {
  totalRequests: number;
  activeRequests: number;
  fundedRequests: number;
  completedRequests: number;
  fundingRatio: number;
  totalRaisedWei: string;
}

export interface RequestReviewChecklist {
  evidenceVerified: boolean;
  identityVerified: boolean;
  urgencyVerified: boolean;
}

export interface RequestReview {
  chainRequestId: number;
  reviewer: string;
  checklist: RequestReviewChecklist;
  notes: string;
  recommendedAction: ReviewRecommendation;
  updatedAt: number;
}

export interface RequestActivityRecord {
  chainRequestId: number;
  action: RequestActivityAction;
  actor: string;
  txHash: string;
  blockNumber: number;
  status: RequestStatus;
  createdAt: number;
  amountWei?: string;
  summary?: string;
}

export interface ContractTransactionResult {
  request: ReliefRequest;
  txHash: string;
  blockNumber: number;
  receipt: TransactionReceipt;
}

export interface CreateRequestInput {
  title: string;
  description: string;
  location: string;
  severity: Severity;
  targetAmountWei: bigint;
  evidenceHash?: string;
}

export interface RequestReviewDraft {
  notes: string;
  recommendedAction: ReviewRecommendation;
  checklist: RequestReviewChecklist;
}

export interface ContractRequestLike {
  id: bigint | number | string;
  requester: string;
  title: string;
  description: string;
  location: string;
  severity: bigint | number | string;
  targetAmount: bigint | number | string;
  raisedAmount: bigint | number | string;
  status: bigint | number | string;
  timestamp: bigint | number | string;
  evidenceHash: string;
}
