import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  requestActivityActionValidator,
  requestStatusValidator,
  reviewRecommendationValidator,
  severityValidator,
} from "./schema";

export const syncRequestAuditEntry = mutation({
  args: {
    snapshot: v.object({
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
    }),
    activity: v.object({
      chainRequestId: v.number(),
      action: requestActivityActionValidator,
      actor: v.string(),
      txHash: v.string(),
      blockNumber: v.number(),
      status: requestStatusValidator,
      createdAt: v.number(),
      amountWei: v.optional(v.string()),
      summary: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const existingRequest = await ctx.db
      .query("requests")
      .withIndex("by_chainRequestId", (q) =>
        q.eq("chainRequestId", args.snapshot.chainRequestId),
      )
      .unique();

    if (existingRequest) {
      await ctx.db.patch(existingRequest._id, {
        ...args.snapshot,
        createdTxHash: existingRequest.createdTxHash,
        createdBlockNumber: existingRequest.createdBlockNumber,
      });
    } else {
      await ctx.db.insert("requests", args.snapshot);
    }

    const existingActivity = await ctx.db
      .query("requestActivity")
      .withIndex("by_txHash", (q) => q.eq("txHash", args.activity.txHash))
      .unique();

    if (!existingActivity) {
      await ctx.db.insert("requestActivity", args.activity);
    }

    return { ok: true };
  },
});

export const upsertRequestReview = mutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    const existingReview = await ctx.db
      .query("requestReviews")
      .withIndex("by_chainRequestId", (q) =>
        q.eq("chainRequestId", args.chainRequestId),
      )
      .unique();

    if (existingReview) {
      await ctx.db.patch(existingReview._id, args);
    } else {
      await ctx.db.insert("requestReviews", args);
    }

    return { ok: true };
  },
});

export const getRequestActivity = query({
  args: { chainRequestId: v.number() },
  handler: async (ctx, args) => {
    const activity = await ctx.db
      .query("requestActivity")
      .withIndex("by_chainRequestId", (q) =>
        q.eq("chainRequestId", args.chainRequestId),
      )
      .collect();

    return activity.sort((left, right) => right.createdAt - left.createdAt);
  },
});

export const getRequestReview = query({
  args: { chainRequestId: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("requestReviews")
      .withIndex("by_chainRequestId", (q) =>
        q.eq("chainRequestId", args.chainRequestId),
      )
      .unique();
  },
});
