import { describe, expect, it } from "vitest";

import { mapContractRequest } from "@/features/requests";

describe("mapContractRequest", () => {
  it("maps contract tuple values into a normalised request model", () => {
    const request = mapContractRequest({
      id: 5n,
      requester: "0x0000000000000000000000000000000000000001",
      title: "Flood Support",
      description: "Description",
      location: "Assam",
      severity: 3n,
      targetAmount: 1000n,
      raisedAmount: 250n,
      status: 1n,
      timestamp: 1700000000n,
      evidenceHash: "ipfs://hash",
    });

    expect(request.chainRequestId).toBe(5);
    expect(request.severity).toBe("Critical");
    expect(request.status).toBe("Approved");
    expect(request.targetAmountWei).toBe("1000");
  });
});
