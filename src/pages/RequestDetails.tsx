import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import { useWeb3 } from "@/context/Web3Context";
import { useAuth } from "@/hooks/use-auth";
import {
  buildRequestActivity,
  buildRequestSnapshot,
  canDisburseRequest,
  canDonateToRequest,
  createEmptyReviewDraft,
  formatActivityAction,
  formatEthFromWei,
  formatRequestDate,
  formatWalletAddress,
  getFundingProgress,
  getSeverityTheme,
  parseEthToWei,
  REVIEW_RECOMMENDATIONS,
  type ReliefRequest,
  type RequestReviewDraft,
} from "@/features/requests";
import {
  approveRequest,
  disburseRequestFunds,
  donateToRequest,
  getRequestById,
  rejectRequest,
} from "@/services/blockchain/reliefFund";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  ShieldCheck,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

function formatDateTime(timestampSeconds: number) {
  return new Date(timestampSeconds * 1000).toLocaleString();
}

export default function RequestDetails() {
  const { id } = useParams();
  const requestId = Number(id);
  const [donationAmount, setDonationAmount] = useState("");
  const [isDonating, setIsDonating] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [request, setRequest] = useState<ReliefRequest | null>(null);
  const [reviewDraft, setReviewDraft] = useState<RequestReviewDraft>(
    createEmptyReviewDraft(),
  );
  const [loading, setLoading] = useState(true);

  const {
    account,
    connectWallet,
    contract,
    contractAddressConfigured,
    isAdmin,
    isWrongNetwork,
  } = useWeb3();
  const { isAuthenticated, user } = useAuth();
  const syncRequestAuditEntry = useMutation(api.requests.syncRequestAuditEntry);
  const upsertRequestReview = useMutation(api.requests.upsertRequestReview);
  const activity = useQuery(
    api.requests.getRequestActivity,
    request ? { chainRequestId: request.chainRequestId } : "skip",
  );
  const review = useQuery(
    api.requests.getRequestReview,
    request ? { chainRequestId: request.chainRequestId } : "skip",
  );

  useEffect(() => {
    if (!contract || !Number.isInteger(requestId) || requestId <= 0) {
      setLoading(false);
      return;
    }

    let isCancelled = false;
    setLoading(true);

    void getRequestById(contract, requestId)
      .then((nextRequest) => {
        if (!isCancelled) {
          setRequest(nextRequest);
        }
      })
      .catch((error) => {
        console.error("Failed to fetch request", error);
        if (!isCancelled) {
          setRequest(null);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [contract, requestId]);

  useEffect(() => {
    if (!review) {
      return;
    }

    setReviewDraft({
      notes: review.notes,
      recommendedAction: review.recommendedAction,
      checklist: review.checklist,
    });
  }, [review]);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  if (!request) {
    return (
      <Layout>
        <div className="py-20 text-center text-muted-foreground">
          {contractAddressConfigured
            ? "Request not found."
            : "Configure the contract address and RPC settings to load request details."}
        </div>
      </Layout>
    );
  }

  const progress = getFundingProgress(
    request.targetAmountWei,
    request.raisedAmountWei,
  );
  const donationsOpen = canDonateToRequest(request.status);
  const canDisburse =
    canDisburseRequest(request.status) && request.raisedAmountWei !== "0";

  const handleSync = async (
    nextRequest: ReliefRequest,
    args: {
      action:
        | "REQUEST_APPROVED"
        | "REQUEST_REJECTED"
        | "DONATION_RECEIVED"
        | "FUNDS_DISBURSED";
      actor: string;
      txHash: string;
      blockNumber: number;
      amountWei?: string;
      summary: string;
    },
  ) => {
    await syncRequestAuditEntry({
      snapshot: buildRequestSnapshot(nextRequest, args),
      activity: buildRequestActivity(
        nextRequest,
        args.action,
        args.actor,
        args,
        {
          amountWei: args.amountWei,
          summary: args.summary,
        },
      ),
    });
  };

  const handleDonate = async () => {
    if (!donationAmount) {
      return;
    }
    if (!account) {
      toast.error("Wallet not connected", {
        description: "Connect your wallet before donating.",
        action: {
          label: "Connect",
          onClick: connectWallet,
        },
      });
      return;
    }
    if (isWrongNetwork) {
      toast.error("Wrong network selected", {
        description: "Switch networks before sending a donation transaction.",
      });
      return;
    }
    if (!contract) {
      return;
    }

    setIsDonating(true);

    try {
      const amountWei = parseEthToWei(donationAmount);
      const transaction = await donateToRequest(
        contract,
        request.chainRequestId,
        amountWei,
      );

      await handleSync(transaction.request, {
        action: "DONATION_RECEIVED",
        actor: account,
        txHash: transaction.txHash,
        blockNumber: transaction.blockNumber,
        amountWei: amountWei.toString(),
        summary: `Donation of ${donationAmount} ETH recorded.`,
      });

      setRequest(transaction.request);
      setDonationAmount("");
      toast.success("Donation successful", {
        description: `You donated ${donationAmount} ETH to this request.`,
      });
    } catch (error) {
      console.error("Donation failed", error);
      toast.error("Donation failed", {
        description:
          error instanceof Error ? error.message : "Transaction failed.",
      });
    } finally {
      setIsDonating(false);
    }
  };

  const handleAdminAction = async (
    action: "approve" | "reject" | "disburse",
  ) => {
    if (!contract || !isAdmin || !account) {
      return;
    }
    if (isWrongNetwork) {
      toast.error("Wrong network selected", {
        description: "Switch networks before submitting an admin transaction.",
      });
      return;
    }

    setIsProcessing(true);

    try {
      const transaction =
        action === "approve"
          ? await approveRequest(contract, request.chainRequestId)
          : action === "reject"
            ? await rejectRequest(contract, request.chainRequestId)
            : await disburseRequestFunds(contract, request.chainRequestId);

      const activityAction =
        action === "approve"
          ? "REQUEST_APPROVED"
          : action === "reject"
            ? "REQUEST_REJECTED"
            : "FUNDS_DISBURSED";

      await handleSync(transaction.request, {
        action: activityAction,
        actor: account,
        txHash: transaction.txHash,
        blockNumber: transaction.blockNumber,
        amountWei: action === "disburse" ? request.raisedAmountWei : undefined,
        summary:
          action === "approve"
            ? "Admin approved the request."
            : action === "reject"
              ? "Admin rejected the request."
              : "Funds were disbursed to the requester.",
      });

      setRequest(transaction.request);
      toast.success(
        action === "approve"
          ? "Request approved successfully"
          : action === "reject"
            ? "Request rejected successfully"
            : "Funds disbursed successfully",
      );
    } catch (error) {
      console.error("Admin action failed", error);
      toast.error("Action failed", {
        description:
          error instanceof Error ? error.message : "Transaction failed.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveReview = async () => {
    if (!request || !account || !isAdmin) {
      return;
    }
    if (!isAuthenticated) {
      toast.error("Sign in required", {
        description: "Sign in with Convex auth to save review notes.",
      });
      return;
    }

    setIsSavingReview(true);
    try {
      await upsertRequestReview({
        chainRequestId: request.chainRequestId,
        reviewer: user?.email || account,
        checklist: reviewDraft.checklist,
        notes: reviewDraft.notes,
        recommendedAction: reviewDraft.recommendedAction,
        updatedAt: Math.floor(Date.now() / 1000),
      });

      toast.success("Review notes saved");
    } catch (error) {
      console.error("Failed to save review", error);
      toast.error("Failed to save review", {
        description:
          error instanceof Error
            ? error.message
            : "Could not persist review notes.",
      });
    } finally {
      setIsSavingReview(false);
    }
  };

  return (
    <Layout>
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div>
            <div className="mb-4 flex flex-wrap gap-3">
              <Badge
                variant="outline"
                className={`rounded-none border-0 ${getSeverityTheme(request.severity)}`}
              >
                {request.severity} Priority
              </Badge>
              <Badge variant="outline" className="rounded-none">
                {request.status}
              </Badge>
            </div>
            <h1 className="mb-4 text-4xl font-bold tracking-tight">
              {request.title}
            </h1>
            <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                {request.location}
              </div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                {formatWalletAddress(request.requester)}
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {formatRequestDate(request.createdAt)}
              </div>
            </div>
          </div>

          {request.evidenceHash ? (
            <div className="overflow-hidden bg-muted aspect-video">
              <img
                src={request.evidenceHash}
                alt="Evidence submitted for the request"
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}

          <div className="max-w-none space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              <h3 className="text-xl font-bold">About this request</h3>
            </div>
            <p className="leading-relaxed text-muted-foreground">
              {request.description}
            </p>
          </div>

          <Card className="border-border shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <CheckCircle2 className="h-5 w-5" />
                What happened here
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {activity === undefined ? (
                <div className="text-sm text-muted-foreground">
                  Loading activity...
                </div>
              ) : activity.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  Nothing has been logged for this request yet.
                </div>
              ) : (
                activity.map((entry) => (
                  <div
                    key={entry._id}
                    className="rounded-lg border border-border p-4"
                  >
                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="font-medium">
                          {formatActivityAction(entry.action)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {entry.summary || entry.txHash}
                        </p>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatDateTime(entry.createdAt)}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span>Actor: {formatWalletAddress(entry.actor)}</span>
                      <span>Status: {entry.status}</span>
                      <span>Block: {entry.blockNumber}</span>
                      {entry.amountWei ? (
                        <span>
                          Amount: {formatEthFromWei(entry.amountWei)} ETH
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {isAdmin ? (
            <Card className="border-border shadow-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <ShieldCheck className="h-5 w-5" />
                  Review notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {!isAuthenticated ? (
                  <div className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
                    Sign in if you want these notes saved with the review
                    workflow.
                  </div>
                ) : null}

                <div className="grid gap-3 md:grid-cols-3">
                  <ReviewCheck
                    label="Evidence verified"
                    checked={reviewDraft.checklist.evidenceVerified}
                    onCheckedChange={(checked) =>
                      setReviewDraft((current) => ({
                        ...current,
                        checklist: {
                          ...current.checklist,
                          evidenceVerified: checked,
                        },
                      }))
                    }
                  />
                  <ReviewCheck
                    label="Identity verified"
                    checked={reviewDraft.checklist.identityVerified}
                    onCheckedChange={(checked) =>
                      setReviewDraft((current) => ({
                        ...current,
                        checklist: {
                          ...current.checklist,
                          identityVerified: checked,
                        },
                      }))
                    }
                  />
                  <ReviewCheck
                    label="Urgency verified"
                    checked={reviewDraft.checklist.urgencyVerified}
                    onCheckedChange={(checked) =>
                      setReviewDraft((current) => ({
                        ...current,
                        checklist: {
                          ...current.checklist,
                          urgencyVerified: checked,
                        },
                      }))
                    }
                  />
                </div>

                <div className="grid gap-2">
                  <label className="text-sm font-medium">
                    Recommended action
                  </label>
                  <Select
                    value={reviewDraft.recommendedAction}
                    onValueChange={(value) =>
                      setReviewDraft((current) => ({
                        ...current,
                        recommendedAction:
                          value as RequestReviewDraft["recommendedAction"],
                      }))
                    }
                  >
                    <SelectTrigger className="rounded-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REVIEW_RECOMMENDATIONS.map((recommendation) => (
                        <SelectItem key={recommendation} value={recommendation}>
                          {recommendation.replace("_", " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <label className="text-sm font-medium">Review notes</label>
                  <Textarea
                    value={reviewDraft.notes}
                    onChange={(event) =>
                      setReviewDraft((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                    className="min-h-[140px] rounded-none"
                    placeholder="Capture verification steps, risk concerns, or documentation gaps."
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleSaveReview}
                    disabled={!isAuthenticated || isSavingReview}
                  >
                    {isSavingReview ? "Saving..." : "Save Review Notes"}
                  </Button>
                  {review ? (
                    <div className="self-center text-sm text-muted-foreground">
                      Last updated {formatDateTime(review.updatedAt)}
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {isAdmin ? (
            <div className="border-t border-border pt-8">
              <h3 className="mb-4 text-xl font-bold">Admin Actions</h3>
              <div className="flex flex-wrap gap-4">
                {request.status === "Pending" ? (
                  <>
                    <Button
                      onClick={() => handleAdminAction("approve")}
                      disabled={isProcessing}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      Approve Request
                    </Button>
                    <Button
                      onClick={() => handleAdminAction("reject")}
                      disabled={isProcessing}
                      variant="destructive"
                    >
                      Reject Request
                    </Button>
                  </>
                ) : null}
                {canDisburse ? (
                  <Button
                    onClick={() => handleAdminAction("disburse")}
                    disabled={isProcessing}
                  >
                    Disburse Funds
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24 rounded-none border-border shadow-lg">
            <CardHeader>
              <CardTitle>Support this request</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span className="text-2xl font-bold">
                    {formatEthFromWei(request.raisedAmountWei)} ETH
                  </span>
                  <span className="mb-1 self-end text-muted-foreground">
                    of {formatEthFromWei(request.targetAmountWei)} ETH goal
                  </span>
                </div>
                <Progress value={progress} className="h-3 rounded-none" />
                <p className="text-right text-xs text-muted-foreground">
                  {Math.round(progress)}% funded
                </p>
              </div>

              {donationsOpen ? (
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Amount (ETH)</label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        placeholder="0.1"
                        value={donationAmount}
                        onChange={(event) =>
                          setDonationAmount(event.target.value)
                        }
                        className="h-12 rounded-none"
                      />
                      <Button
                        className="h-12 rounded-none px-6"
                        onClick={handleDonate}
                        disabled={isDonating || !donationAmount}
                      >
                        {isDonating ? "..." : "Donate"}
                      </Button>
                    </div>
                  </div>
                  <p className="text-center text-xs text-muted-foreground">
                    Donations settle on-chain and are reflected in the request
                    activity timeline.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg bg-muted/50 p-4 pt-4 text-center">
                  <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-yellow-500" />
                  <p className="font-medium">
                    Donations are currently disabled
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {request.status === "Pending"
                      ? "This request is awaiting admin approval."
                      : request.status === "Funded"
                        ? "The target amount has already been reached."
                        : request.status === "Completed"
                          ? "Funds have already been disbursed."
                          : "This request is no longer accepting donations."}
                  </p>
                </div>
              )}

              {!account ? (
                <Button
                  variant="outline"
                  className="w-full rounded-none"
                  onClick={connectWallet}
                >
                  Connect Wallet To Contribute
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function ReviewCheck({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 rounded-lg border border-border p-4 text-sm">
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
      />
      <span>{label}</span>
    </label>
  );
}
