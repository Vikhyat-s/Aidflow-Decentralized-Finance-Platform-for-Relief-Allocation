import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, Globe, Activity } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import Layout from "@/components/Layout";

export default function Landing() {
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center text-center space-y-12 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-6 max-w-3xl"
        >
          <h1 className="text-6xl md:text-8xl font-bold tracking-tighter leading-none">
            Transparent <br /> Relief.
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Built for relief drives where people want to see what was asked for,
            what was raised, and when the money actually moved.
          </p>
          <div className="flex gap-4 justify-center pt-8">
            <Button
              asChild
              size="lg"
              className="rounded-none h-14 px-8 text-lg"
            >
              <Link to="/dashboard">
                View Requests <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-none h-14 px-8 text-lg"
            >
              <Link to="/create-request">Request Aid</Link>
            </Button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 pt-24 w-full">
          <Feature
            icon={<ShieldCheck className="h-8 w-8" />}
            title="Secure & Verified"
            description="Requests go through a review step first, and payouts only happen through the contract."
          />
          <Feature
            icon={<Globe className="h-8 w-8" />}
            title="Global Reach"
            description="Anyone with a wallet can open a request or back one without going through a central operator."
          />
          <Feature
            icon={<Activity className="h-8 w-8" />}
            title="Audit Timeline"
            description="Every approval, donation, and payout is tied back to the same request history."
          />
        </div>
      </div>
    </Layout>
  );
}

function Feature({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center space-y-4 p-6 border border-transparent hover:border-border transition-colors duration-300">
      <div className="p-3 bg-secondary rounded-none">{icon}</div>
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
