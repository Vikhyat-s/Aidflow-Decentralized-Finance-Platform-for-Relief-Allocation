import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

export const requestStatusValidator = v.union(
  v.literal("Pending"),
  v.literal("Approved"),
  v.literal("Rejected"),
  v.literal("Funded"),
  v.literal("Completed"),
);

export const severityValidator = v.union(
  v.literal("Low"),
  v.literal("Medium"),
  v.literal("High"),
  v.literal("Critical"),
);

export const requestActivityActionValidator = v.union(
  v.literal("REQUEST_CREATED"),
  v.literal("REQUEST_APPROVED"),
  v.literal("REQUEST_REJECTED"),
  v.literal("DONATION_RECEIVED"),
  v.literal("FUNDS_DISBURSED"),
);

export const reviewRecommendationValidator = v.union(
  v.literal("needs_review"),
  v.literal("approve"),
  v.literal("reject"),
);

const schema = defineSchema({
  ...authTables,
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: v.optional(roleValidator),
  }).index("email", ["email"]),

  requests: defineTable({
    chainRequestId: v.number(),
    requester: v.string(),
    createdTxHash: v.string(),
    createdBlockNumber: v.number(),
    lastSyncedBlockNumber: v.number(),
    lastSyncedAt: v.number(),
    lastKnownStatus: requestStatusValidator,
    severity: severityValidator,
    targetAmountWei: v.string(),
    createdAt: v.number(),
  }).index("by_chainRequestId", ["chainRequestId"]),

  requestActivity: defineTable({
    chainRequestId: v.number(),
    action: requestActivityActionValidator,
    actor: v.string(),
    txHash: v.string(),
    blockNumber: v.number(),
    status: requestStatusValidator,
    createdAt: v.number(),
    amountWei: v.optional(v.string()),
    summary: v.optional(v.string()),
  })
    .index("by_chainRequestId", ["chainRequestId"])
    .index("by_txHash", ["txHash"]),

  requestReviews: defineTable({
    chainRequestId: v.number(),
    reviewer: v.string(),
    checklist: v.object({
      evidenceVerified: v.boolean(),
      identityVerified: v.boolean(),
      urgencyVerified: v.boolean(),
    }),
    notes: v.string(),
    recommendedAction: reviewRecommendationValidator,
    updatedAt: v.number(),
  }).index("by_chainRequestId", ["chainRequestId"]),
});

export default schema;
