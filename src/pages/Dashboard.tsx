import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useWeb3 } from "@/context/Web3Context";
import {
  computeRequestAnalytics,
  formatEthFromWei,
  formatRequestDate,
  getFundingProgress,
  getSeverityTheme,
  type ReliefRequest,
} from "@/features/requests";
import { getAllRequests } from "@/services/blockchain/reliefFund";
import {
  Activity,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";

export default function Dashboard() {
  const {
    contract,
    contractAddressConfigured,
    isLoading: walletLoading,
  } = useWeb3();
  const [requests, setRequests] = useState<ReliefRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    if (!contract) {
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      setRequests(await getAllRequests(contract));
    } catch (error) {
      console.error("Failed to load requests", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!contract) {
      setLoading(walletLoading);
      return;
    }

    let isCancelled = false;
    setLoading(true);

    void getAllRequests(contract)
      .then((nextRequests) => {
        if (!isCancelled) {
          setRequests(nextRequests);
        }
      })
      .catch((error) => {
        console.error("Failed to load requests", error);
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [contract, walletLoading]);

  const analytics = computeRequestAnalytics(requests);

  return (
    <Layout>
      <div className="space-y-10">
        <div className="flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Open requests</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              See what still needs funding, what is close to target, and what
              has already been paid out.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchRequests}
            disabled={loading || !contract}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <AnalyticsCard
            icon={<Wallet className="h-4 w-4" />}
            label="Total Raised"
            value={`${formatEthFromWei(analytics.totalRaisedWei)} ETH`}
          />
          <AnalyticsCard
            icon={<Activity className="h-4 w-4" />}
            label="Active Requests"
            value={String(analytics.activeRequests)}
          />
          <AnalyticsCard
            icon={<CheckCircle2 className="h-4 w-4" />}
            label="Funded Requests"
            value={String(
              analytics.fundedRequests + analytics.completedRequests,
            )}
          />
          <AnalyticsCard
            icon={<Activity className="h-4 w-4" />}
            label="Funding Ratio"
            value={`${Math.round(analytics.fundingRatio)}%`}
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-6 py-16 text-center text-muted-foreground">
            {contractAddressConfigured
              ? "No requests are currently available on-chain."
              : "Configure the contract address and RPC settings to load requests."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {requests.map((request) => (
              <RequestCard key={request.chainRequestId} request={request} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

function AnalyticsCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card className="border-border shadow-none">
      <CardHeader className="space-y-2 pb-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {icon}
          {label}
        </div>
        <CardTitle className="text-3xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function RequestCard({ request }: { request: ReliefRequest }) {
  const progress = getFundingProgress(
    request.targetAmountWei,
    request.raisedAmountWei,
  );
  const isDonationOpen = request.status === "Approved";

  return (
    <Card className="flex flex-col border border-border shadow-none transition-colors duration-300 hover:border-primary">
      <CardHeader className="space-y-4">
        <div className="flex items-start justify-between gap-3">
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
        <div>
          <CardTitle className="text-xl leading-tight">
            {request.title}
          </CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            {request.location} • {formatRequestDate(request.createdAt)}
          </p>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-6">
        <p className="line-clamp-3 text-sm text-muted-foreground">
          {request.description}
        </p>
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span>{formatEthFromWei(request.raisedAmountWei)} ETH raised</span>
            <span className="text-muted-foreground">
              of {formatEthFromWei(request.targetAmountWei)} ETH
            </span>
          </div>
          <Progress value={progress} className="h-2 rounded-none" />
        </div>
      </CardContent>
      <CardFooter>
        <Button
          asChild
          className="w-full rounded-none"
          variant={isDonationOpen ? "default" : "secondary"}
        >
          <Link to={`/request/${request.chainRequestId}`}>
            {isDonationOpen ? "Donate Now" : "View Details"}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
