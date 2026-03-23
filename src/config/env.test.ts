import { describe, expect, it } from "vitest";

import { parseAppEnv } from "@/config/env";

describe("parseAppEnv", () => {
  it("normalises the configured client runtime environment", () => {
    const env = parseAppEnv({
      VITE_CONVEX_URL: "https://example.convex.cloud",
      VITE_CONTRACT_ADDRESS: "0x0000000000000000000000000000000000000001",
      VITE_RPC_URL: "http://127.0.0.1:8545",
      VITE_CHAIN_ID: "11155111",
    });

    expect(env.convexUrl).toBe("https://example.convex.cloud");
    expect(env.contractAddress).toBe(
      "0x0000000000000000000000000000000000000001",
    );
    expect(env.chainId).toBe(11155111);
    expect(env.rpcUrl).toBe("http://127.0.0.1:8545");
  });

  it("rejects malformed contract addresses", () => {
    expect(() =>
      parseAppEnv({
        VITE_CONVEX_URL: "https://example.convex.cloud",
        VITE_CONTRACT_ADDRESS: "not-an-address",
      }),
    ).toThrowError(/VITE_CONTRACT_ADDRESS/);
  });
});
