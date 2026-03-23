import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ethers } from "ethers";
import { toast } from "sonner";

import { appEnv } from "@/config/env";
import {
  createReadOnlyContract,
  createSignerContract,
  type AidFlowProvider,
  type ReliefFundContract,
} from "@/services/blockchain/reliefFund";

interface EthereumProvider {
  on?: (eventName: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    eventName: string,
    listener: (...args: unknown[]) => void,
  ) => void;
}

interface Web3ContextType {
  account: string | null;
  provider: AidFlowProvider | null;
  contract: ReliefFundContract | null;
  isAdmin: boolean;
  isLoading: boolean;
  isWrongNetwork: boolean;
  chainId: number | null;
  supportedChainId: number;
  contractAddressConfigured: boolean;
  connectWallet: () => Promise<void>;
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

async function resolveOwnerState(
  contract: ReliefFundContract | null,
  account: string | null,
) {
  if (!contract || !account) {
    return false;
  }

  try {
    const owner = await contract.owner();
    return owner.toLowerCase() === account.toLowerCase();
  } catch (error) {
    console.error("Failed to resolve contract owner", error);
    return false;
  }
}

export function Web3Provider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [provider, setProvider] = useState<AidFlowProvider | null>(null);
  const [contract, setContract] = useState<ReliefFundContract | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isWrongNetwork, setIsWrongNetwork] = useState(false);
  const [chainId, setChainId] = useState<number | null>(null);

  const fallbackProvider = useMemo(() => {
    if (!appEnv.rpcUrl) {
      return null;
    }

    return new ethers.JsonRpcProvider(appEnv.rpcUrl, appEnv.chainId);
  }, []);

  useEffect(() => {
    const refreshConnection = async () => {
      let nextAccount: string | null = null;
      let nextProvider: AidFlowProvider | null = fallbackProvider;
      let nextContract: ReliefFundContract | null = null;
      let nextIsWrongNetwork = false;
      let nextChainId: number | null = fallbackProvider ? appEnv.chainId : null;

      try {
        if (window.ethereum) {
          const browserProvider = new ethers.BrowserProvider(window.ethereum);
          const network = await browserProvider.getNetwork();
          const browserChainId = Number(network.chainId);
          nextChainId = browserChainId;
          nextIsWrongNetwork = browserChainId !== appEnv.chainId;

          const accounts = await browserProvider.listAccounts();
          nextAccount = accounts[0]?.address ?? null;

          if (appEnv.contractAddress) {
            if (nextAccount && !nextIsWrongNetwork) {
              nextProvider = browserProvider;
              nextContract = await createSignerContract(
                appEnv.contractAddress,
                browserProvider,
              );
            } else if (!nextIsWrongNetwork) {
              nextProvider = browserProvider;
              nextContract = createReadOnlyContract(
                appEnv.contractAddress,
                browserProvider,
              );
            } else if (fallbackProvider) {
              nextProvider = fallbackProvider;
              nextContract = createReadOnlyContract(
                appEnv.contractAddress,
                fallbackProvider,
              );
            }
          }
        } else if (fallbackProvider && appEnv.contractAddress) {
          nextContract = createReadOnlyContract(
            appEnv.contractAddress,
            fallbackProvider,
          );
        }
      } catch (error) {
        console.error("Failed to initialise wallet state", error);
      } finally {
        setAccount(nextAccount);
        setProvider(nextProvider);
        setContract(nextContract);
        setChainId(nextChainId);
        setIsWrongNetwork(nextIsWrongNetwork);
        setIsAdmin(await resolveOwnerState(nextContract, nextAccount));
        setIsLoading(false);
      }
    };

    void refreshConnection();

    const ethereumProvider = window.ethereum as EthereumProvider | undefined;
    if (!ethereumProvider?.on) {
      return;
    }

    const handleAccountsChanged = () => {
      setIsLoading(true);
      void refreshConnection();
    };
    const handleChainChanged = () => {
      setIsLoading(true);
      void refreshConnection();
    };

    ethereumProvider.on("accountsChanged", handleAccountsChanged);
    ethereumProvider.on("chainChanged", handleChainChanged);

    return () => {
      ethereumProvider.removeListener?.(
        "accountsChanged",
        handleAccountsChanged,
      );
      ethereumProvider.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [fallbackProvider]);

  const connectWallet = async () => {
    if (!window.ethereum) {
      toast.error("Wallet not found", {
        description:
          "Install MetaMask or configure a wallet-compatible browser extension.",
        action: {
          label: "Install",
          onClick: () => window.open("https://metamask.io/download/", "_blank"),
        },
      });
      return;
    }

    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const network = await browserProvider.getNetwork();
      const browserChainId = Number(network.chainId);

      if (browserChainId !== appEnv.chainId) {
        setIsWrongNetwork(true);
        toast.error("Wrong network selected", {
          description: `Switch your wallet to chain id ${appEnv.chainId} before sending transactions.`,
        });
        return;
      }

      const accounts = await browserProvider.send("eth_requestAccounts", []);
      const nextAccount = accounts[0] ?? null;
      const nextContract = appEnv.contractAddress
        ? await createSignerContract(appEnv.contractAddress, browserProvider)
        : null;

      setAccount(nextAccount);
      setProvider(browserProvider);
      setContract(nextContract);
      setChainId(browserChainId);
      setIsWrongNetwork(false);
      setIsAdmin(await resolveOwnerState(nextContract, nextAccount));

      if (nextAccount) {
        toast.success("Wallet connected", {
          description: `Connected to ${nextAccount.slice(0, 6)}...${nextAccount.slice(-4)}`,
        });
      }
    } catch (error) {
      console.error("Wallet connection failed", error);
      toast.error("Connection failed", {
        description: "The wallet connection request could not be completed.",
      });
    }
  };

  return (
    <Web3Context.Provider
      value={{
        account,
        provider,
        contract,
        isAdmin,
        isLoading,
        isWrongNetwork,
        chainId,
        supportedChainId: appEnv.chainId,
        contractAddressConfigured: Boolean(appEnv.contractAddress),
        connectWallet,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error("useWeb3 must be used within a Web3Provider");
  }

  return context;
}

declare global {
  interface Window {
    ethereum?: ethers.Eip1193Provider;
  }
}
