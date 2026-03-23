import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  buildRequestActivity,
  buildRequestSnapshot,
  parseEthToWei,
  SEVERITY_LEVELS,
  type Severity,
} from "@/features/requests";
import { createRequest } from "@/services/blockchain/reliefFund";
import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

export default function CreateRequest() {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const syncRequestAuditEntry = useMutation(api.requests.syncRequestAuditEntry);
  const {
    account,
    connectWallet,
    contract,
    contractAddressConfigured,
    isWrongNetwork,
  } = useWeb3();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    targetAmount: "",
    severity: "",
    location: "",
    evidence: "",
  });

  const handleChange = (field: keyof typeof formData, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!account) {
      toast.error("Wallet not connected", {
        description:
          "Connect your wallet before submitting an on-chain request.",
        action: {
          label: "Connect",
          onClick: connectWallet,
        },
      });
      return;
    }

    if (isWrongNetwork) {
      toast.error("Wrong network selected", {
        description:
          "Switch to the configured network before submitting a request.",
      });
      return;
    }

    if (!contract || !contractAddressConfigured) {
      toast.error("Contract not configured", {
        description: "Set VITE_CONTRACT_ADDRESS before using write flows.",
      });
      return;
    }

    if (!formData.severity) {
      toast.error("Severity required", {
        description: "Choose a severity level before submitting the request.",
      });
      return;
    }

    setIsLoading(true);

    try {
      const transaction = await createRequest(contract, {
        title: formData.title,
        description: formData.description,
        location: formData.location,
        severity: formData.severity as Severity,
        targetAmountWei: parseEthToWei(formData.targetAmount),
        evidenceHash: formData.evidence || "",
      });

      await syncRequestAuditEntry({
        snapshot: buildRequestSnapshot(transaction.request, transaction),
        activity: buildRequestActivity(
          transaction.request,
          "REQUEST_CREATED",
          account,
          transaction,
          {
            summary: "Aid request submitted on-chain.",
          },
        ),
      });

      toast.success("Request created successfully", {
        description: "The relief request is now pending review on-chain.",
      });
      navigate(`/request/${transaction.request.chainRequestId}`);
    } catch (error) {
      console.error("Request creation failed", error);
      const description =
        error instanceof Error
          ? error.message
          : "Unknown error occurred during request creation.";
      toast.error("Failed to create request", {
        description,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-2xl">
        <Card className="border-none shadow-none">
          <CardHeader className="px-0">
            <CardTitle className="text-3xl font-bold">
              Create Relief Request
            </CardTitle>
            <CardDescription className="text-lg">
              Use this form for a real relief case with a location, a target
              amount, and enough context for someone else to review it. Once
              submitted, it is written on-chain and waits for approval.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="title">Request Title</Label>
                  <Input
                    id="title"
                    placeholder="Flood Relief for Village X"
                    required
                    className="h-12 rounded-none"
                    value={formData.title}
                    onChange={(event) =>
                      handleChange("title", event.target.value)
                    }
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the situation, what is needed, and who will benefit."
                    className="min-h-[150px] resize-none rounded-none"
                    required
                    value={formData.description}
                    onChange={(event) =>
                      handleChange("description", event.target.value)
                    }
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="amount">Target Amount (ETH)</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      required
                      className="h-12 rounded-none"
                      value={formData.targetAmount}
                      onChange={(event) =>
                        handleChange("targetAmount", event.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="severity">Severity Level</Label>
                    <Select
                      value={formData.severity}
                      onValueChange={(value) => handleChange("severity", value)}
                    >
                      <SelectTrigger
                        id="severity"
                        className="h-12 rounded-none"
                      >
                        <SelectValue placeholder="Select severity" />
                      </SelectTrigger>
                      <SelectContent>
                        {SEVERITY_LEVELS.map((severity) => (
                          <SelectItem key={severity} value={severity}>
                            {severity}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="City, Region"
                    required
                    className="h-12 rounded-none"
                    value={formData.location}
                    onChange={(event) =>
                      handleChange("location", event.target.value)
                    }
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="evidence">
                    Evidence (image or document URL)
                  </Label>
                  <Input
                    id="evidence"
                    placeholder="https://..."
                    className="h-12 rounded-none"
                    value={formData.evidence}
                    onChange={(event) =>
                      handleChange("evidence", event.target.value)
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Link supporting evidence such as local reports, images, or
                    verification documents.
                  </p>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="h-14 w-full rounded-none text-lg"
                disabled={isLoading}
              >
                {isLoading ? "Submitting..." : "Submit Request"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
