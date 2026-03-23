import { Link, useLocation } from "react-router";
import { useWeb3 } from "@/context/Web3Context";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { motion } from "framer-motion";
import { formatWalletAddress } from "@/features/requests";
import { ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  const {
    account,
    chainId,
    connectWallet,
    contractAddressConfigured,
    isWrongNetwork,
    supportedChainId,
  } = useWeb3();
  const location = useLocation();

  const navItems = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Create Request", path: "/create-request" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground font-sans">
      <header className="border-b border-border py-6 px-8 flex justify-between items-center sticky top-0 bg-background/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-8">
          <Link to="/" className="text-2xl font-bold tracking-tighter">
            AidFlow
          </Link>
          <nav className="hidden md:flex gap-6">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`text-sm font-medium transition-colors hover:text-primary ${
                  location.pathname === item.path
                    ? "text-primary"
                    : "text-muted-foreground"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
        <div>
          {account ? (
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500"></div>
              <span className="text-sm font-mono text-muted-foreground">
                {formatWalletAddress(account)}
              </span>
            </div>
          ) : (
            <Button
              onClick={connectWallet}
              variant="outline"
              className="rounded-none border-primary hover:bg-primary hover:text-primary-foreground transition-all"
            >
              Connect Wallet
            </Button>
          )}
        </div>
      </header>
      <main className="flex-1 container mx-auto px-4 py-12 max-w-6xl">
        {isWrongNetwork || !contractAddressConfigured ? (
          <Alert className="mb-6 border-amber-200 bg-amber-50 text-amber-900">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Network check required</AlertTitle>
            <AlertDescription>
              {isWrongNetwork
                ? `Connected chain id ${chainId ?? "unknown"} does not match the configured chain id ${supportedChainId}. Switch networks before sending transactions.`
                : "Set VITE_CONTRACT_ADDRESS before using write actions from the UI."}
            </AlertDescription>
          </Alert>
        ) : null}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {children}
        </motion.div>
      </main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <p>© 2026 AidFlow. Built to keep relief requests auditable from intake to payout.</p>
      </footer>
    </div>
  );
}
