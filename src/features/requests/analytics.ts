import type {
  ReliefRequest,
  RequestAnalytics,
} from "@/features/requests/types";

export function computeRequestAnalytics(
  requests: ReliefRequest[],
): RequestAnalytics {
  const totalRaisedWei = requests.reduce(
    (sum, request) => sum + BigInt(request.raisedAmountWei),
    0n,
  );

  const activeRequests = requests.filter(
    (request) => request.status === "Approved" || request.status === "Pending",
  ).length;
  const fundedRequests = requests.filter(
    (request) => request.status === "Funded",
  ).length;
  const completedRequests = requests.filter(
    (request) => request.status === "Completed",
  ).length;
  const successfulRequests = fundedRequests + completedRequests;

  return {
    totalRequests: requests.length,
    activeRequests,
    fundedRequests,
    completedRequests,
    fundingRatio:
      requests.length === 0 ? 0 : (successfulRequests / requests.length) * 100,
    totalRaisedWei: totalRaisedWei.toString(),
  };
}
