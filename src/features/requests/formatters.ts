import { ethers } from "ethers";

import {
  REVIEW_RECOMMENDATIONS,
  REQUEST_STATUSES,
  SEVERITY_LEVELS,
  type RequestActivityAction,
  type RequestReviewDraft,
  type RequestStatus,
  type Severity,
} from "@/features/requests/types";

function toBigIntValue(value: bigint | string | number) {
  if (typeof value === "bigint") {
    return value;
  }

  if (typeof value === "number") {
    return BigInt(value);
  }

  return BigInt(value);
}

export function parseEthToWei(amount: string) {
  return ethers.parseEther(amount);
}

export function formatEthFromWei(
  value: bigint | string | number,
  maxFractionDigits = 4,
) {
  const formatted = Number(ethers.formatEther(toBigIntValue(value)));
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: formatted >= 1 ? 2 : 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(formatted);
}

export function formatWalletAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatRequestDate(timestampSeconds: number) {
  return new Date(timestampSeconds * 1000).toLocaleDateString();
}

export function getRequestStatusLabel(status: RequestStatus) {
  return status;
}

export function getSeverityLabel(severity: Severity) {
  return severity;
}

export function getSeverityTheme(severity: Severity) {
  switch (severity) {
    case "Critical":
      return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-100";
    case "High":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-100";
    case "Medium":
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-100";
    default:
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-100";
  }
}

export function getFundingProgress(
  targetAmountWei: string,
  raisedAmountWei: string,
) {
  const target = Number(ethers.formatEther(targetAmountWei));
  if (target === 0) {
    return 0;
  }

  const raised = Number(ethers.formatEther(raisedAmountWei));
  return Math.min((raised / target) * 100, 100);
}

export function canDonateToRequest(status: RequestStatus) {
  return status === "Approved";
}

export function canDisburseRequest(status: RequestStatus) {
  return status === "Approved" || status === "Funded";
}

export function formatActivityAction(action: RequestActivityAction) {
  switch (action) {
    case "REQUEST_CREATED":
      return "Request created";
    case "REQUEST_APPROVED":
      return "Request approved";
    case "REQUEST_REJECTED":
      return "Request rejected";
    case "DONATION_RECEIVED":
      return "Donation received";
    case "FUNDS_DISBURSED":
      return "Funds disbursed";
  }
}

export function createEmptyReviewDraft(): RequestReviewDraft {
  return {
    notes: "",
    recommendedAction: REVIEW_RECOMMENDATIONS[0],
    checklist: {
      evidenceVerified: false,
      identityVerified: false,
      urgencyVerified: false,
    },
  };
}

export function getRequestStatusValue(index: number): RequestStatus {
  return REQUEST_STATUSES[index] ?? REQUEST_STATUSES[0];
}

export function getSeverityValue(index: number): Severity {
  return SEVERITY_LEVELS[index] ?? SEVERITY_LEVELS[0];
}
