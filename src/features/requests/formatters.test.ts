import { describe, expect, it } from "vitest";

import {
  computeRequestAnalytics,
  createEmptyReviewDraft,
  formatEthFromWei,
  getFundingProgress,
} from "@/features/requests";

describe("request helpers", () => {
  it("formats wei values for UI display", () => {
    expect(formatEthFromWei("1500000000000000000")).toBe("1.50");
  });

  it("computes capped funding progress", () => {
    expect(
      Math.round(
        getFundingProgress("1000000000000000000", "1500000000000000000"),
      ),
    ).toBe(100);
  });

  it("computes aggregate request analytics", () => {
    const analytics = computeRequestAnalytics([
      {
        chainRequestId: 1,
        requester: "0x1",
        title: "A",
        description: "B",
        location: "C",
        severity: "High",
        targetAmountWei: "10",
        raisedAmountWei: "5",
        status: "Approved",
        createdAt: 10,
        evidenceHash: "",
      },
      {
        chainRequestId: 2,
        requester: "0x2",
        title: "A",
        description: "B",
        location: "C",
        severity: "Low",
        targetAmountWei: "20",
        raisedAmountWei: "20",
        status: "Completed",
        createdAt: 11,
        evidenceHash: "",
      },
    ]);

    expect(analytics.totalRequests).toBe(2);
    expect(analytics.activeRequests).toBe(1);
    expect(analytics.completedRequests).toBe(1);
    expect(analytics.totalRaisedWei).toBe("25");
  });

  it("creates an empty admin review draft", () => {
    const draft = createEmptyReviewDraft();

    expect(draft.recommendedAction).toBe("needs_review");
    expect(draft.checklist.evidenceVerified).toBe(false);
  });
});
