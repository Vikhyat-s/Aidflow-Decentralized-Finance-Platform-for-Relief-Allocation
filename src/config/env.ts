import { z } from "zod";

export const rawAppEnv = {
  VITE_CONVEX_URL: import.meta.env.VITE_CONVEX_URL,
  VITE_CONTRACT_ADDRESS: import.meta.env.VITE_CONTRACT_ADDRESS,
  VITE_RPC_URL: import.meta.env.VITE_RPC_URL,
  VITE_CHAIN_ID: import.meta.env.VITE_CHAIN_ID,
};

const appEnvSchema = z.object({
  VITE_CONVEX_URL: z.string().min(1, "VITE_CONVEX_URL is required."),
  VITE_CONTRACT_ADDRESS: z
    .string()
    .regex(
      /^0x[a-fA-F0-9]{40}$/,
      "VITE_CONTRACT_ADDRESS must be a valid address.",
    )
    .optional()
    .or(z.literal("")),
  VITE_RPC_URL: z.string().url().optional().or(z.literal("")),
  VITE_CHAIN_ID: z
    .string()
    .regex(/^\d+$/, "VITE_CHAIN_ID must be an integer.")
    .default("31337"),
});

export function parseAppEnv(env: Partial<typeof rawAppEnv>) {
  const parsed = appEnvSchema.parse({
    VITE_CONVEX_URL: env.VITE_CONVEX_URL,
    VITE_CONTRACT_ADDRESS: env.VITE_CONTRACT_ADDRESS ?? "",
    VITE_RPC_URL: env.VITE_RPC_URL ?? "",
    VITE_CHAIN_ID: env.VITE_CHAIN_ID ?? "31337",
  });

  return {
    convexUrl: parsed.VITE_CONVEX_URL,
    contractAddress: parsed.VITE_CONTRACT_ADDRESS || null,
    rpcUrl: parsed.VITE_RPC_URL || null,
    chainId: Number(parsed.VITE_CHAIN_ID),
  };
}

export const appEnv = parseAppEnv({
  ...rawAppEnv,
  VITE_CONVEX_URL:
    rawAppEnv.VITE_CONVEX_URL ??
    (import.meta.env.VITEST ? "https://example.convex.cloud" : undefined),
});
