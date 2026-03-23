import { ethers, type ContractTransactionResponse } from "ethers";

import ReliefFundABI from "@/abi/ReliefFund.json";
import {
  mapContractRequest,
  type ContractTransactionResult,
  type CreateRequestInput,
  type ReliefRequest,
  type Severity,
} from "@/features/requests";

export type ReliefFundContract = ethers.Contract;
export type AidFlowProvider = ethers.BrowserProvider | ethers.JsonRpcProvider;

const severityToIndex: Record<Severity, number> = {
  Low: 0,
  Medium: 1,
  High: 2,
  Critical: 3,
};

function assertReceipt(
  receipt: Awaited<ReturnType<ContractTransactionResponse["wait"]>>,
) {
  if (!receipt) {
    throw new Error("Transaction receipt was not returned.");
  }

  return receipt;
}

async function finalizeTransaction(
  contract: ReliefFundContract,
  requestId: number,
  tx: ContractTransactionResponse,
) {
  const receipt = assertReceipt(await tx.wait());
  const request = await getRequestById(contract, requestId);

  return {
    request,
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    receipt,
  } satisfies ContractTransactionResult;
}

function extractCreatedRequestId(
  contract: ReliefFundContract,
  receipt: Awaited<ReturnType<ContractTransactionResponse["wait"]>>,
) {
  const confirmedReceipt = assertReceipt(receipt);

  for (const log of confirmedReceipt.logs) {
    try {
      const parsedLog = contract.interface.parseLog({
        topics: log.topics,
        data: log.data,
      });

      if (parsedLog?.name === "RequestCreated") {
        return Number(parsedLog.args.id);
      }
    } catch {
      continue;
    }
  }

  throw new Error("Unable to determine the newly created request id.");
}

export function createReadOnlyContract(
  address: string,
  provider: AidFlowProvider,
) {
  return new ethers.Contract(address, ReliefFundABI, provider);
}

export async function createSignerContract(
  address: string,
  provider: ethers.BrowserProvider,
) {
  const signer = await provider.getSigner();
  return new ethers.Contract(address, ReliefFundABI, signer);
}

export async function getAllRequests(contract: ReliefFundContract) {
  const requests = await contract.getAllRequests();
  return requests.map(mapContractRequest).reverse() as ReliefRequest[];
}

export async function getRequestById(
  contract: ReliefFundContract,
  requestId: number,
) {
  const request = await contract.getRequest(requestId);
  return mapContractRequest(request);
}

export async function createRequest(
  contract: ReliefFundContract,
  input: CreateRequestInput,
) {
  const tx = await contract.createRequest(
    input.title,
    input.description,
    input.location,
    severityToIndex[input.severity],
    input.targetAmountWei,
    input.evidenceHash ?? "",
  );

  const receipt = assertReceipt(await tx.wait());
  const requestId = extractCreatedRequestId(contract, receipt);
  const request = await getRequestById(contract, requestId);

  return {
    request,
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    receipt,
  } satisfies ContractTransactionResult;
}

export async function approveRequest(
  contract: ReliefFundContract,
  requestId: number,
) {
  const tx = await contract.approveRequest(requestId);
  return finalizeTransaction(contract, requestId, tx);
}

export async function rejectRequest(
  contract: ReliefFundContract,
  requestId: number,
) {
  const tx = await contract.rejectRequest(requestId);
  return finalizeTransaction(contract, requestId, tx);
}

export async function donateToRequest(
  contract: ReliefFundContract,
  requestId: number,
  amountWei: bigint,
) {
  const tx = await contract.donate(requestId, { value: amountWei });
  return finalizeTransaction(contract, requestId, tx);
}

export async function disburseRequestFunds(
  contract: ReliefFundContract,
  requestId: number,
) {
  const tx = await contract.disburseFunds(requestId);
  return finalizeTransaction(contract, requestId, tx);
}
