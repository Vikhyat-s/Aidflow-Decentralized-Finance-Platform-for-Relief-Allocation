import {
  type ContractRequestLike,
  type ReliefRequest,
} from "@/features/requests/types";
import {
  getRequestStatusValue,
  getSeverityValue,
} from "@/features/requests/formatters";

function toNumberValue(value: bigint | number | string) {
  if (typeof value === "number") {
    return value;
  }

  return Number(value);
}

function toStringValue(value: bigint | number | string) {
  if (typeof value === "string") {
    return value;
  }

  return value.toString();
}

export function mapContractRequest(raw: ContractRequestLike): ReliefRequest {
  return {
    chainRequestId: toNumberValue(raw.id),
    requester: raw.requester,
    title: raw.title,
    description: raw.description,
    location: raw.location,
    severity: getSeverityValue(toNumberValue(raw.severity)),
    targetAmountWei: toStringValue(raw.targetAmount),
    raisedAmountWei: toStringValue(raw.raisedAmount),
    status: getRequestStatusValue(toNumberValue(raw.status)),
    createdAt: toNumberValue(raw.timestamp),
    evidenceHash: raw.evidenceHash,
  };
}
