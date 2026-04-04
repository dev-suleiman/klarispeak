"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { CheckCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    name: "Free",
    price: { usd: 0, ghs: 0 },
    desc: "Perfect to get started",
    features: [
      "Unlimited session browsing",
      "Create sessions (30–80 pts each)",
      "Up to 8 audience members",
      "1 AI practice session/month",
      "Post-session feedback",
      "50 welcome points",
    ],
    cta: "Get Started Free",
    tier: "FREE",
  },
  {
    name: "Pro",
    price: { usd: 9, ghs: 120 },
    desc: "For serious practitioners",
    popular: true,
    features: [
      "Everything in Free",
      "Unlimited AI practice sessions",
      "Up to 25 audience members",
      "Session recording + transcripts",
      "Advanced score analytics",
      "Priority session placement",
      "Export PDF reports",
    ],
    cta: "Get Pro",
    tier: "PRO",
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
  },
  {
    name: "Coach",
    price: { usd: 29, ghs: 380 },
    desc: "For professional coaches",
    features: [
      "Everything in Pro",
      "Up to 100 audience members",
      "Coach dashboard",
      "Manage student roster",
      "Assign sessions to students",
      "Custom feedback form questions",
      "Cohort progress reports",
    ],
    cta: "Get Coach",
    tier: "COACH",
  },
];

export default function PricingPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { addToast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);
  // Detect GH for Paystack pricing display
  const isAfrica = typeof navigator !== "undefined" && navigator.language?.startsWith("ak");

  async function handleUpgrade(plan: typeof PLANS[0]) {
    if (!session?.user) { router.push("/register"); return; }
    if (plan.tier === "FREE") { router.push("/dashboard"); return; }
    if ((session.user as any).subscriptionTier === plan.tier) {
      addToast({ type: "info", message: "You're already on this plan." });
      return;
    }
    setLoading(plan.tier);
    try {
      const res = await fetch("/api/payments/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: plan.tier }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.href = data.url;
    } catch (err: any) {
      addToast({ type: "error", message: err.message ?? "Failed to start checkout" });
    } finally {
      setLoading(null);
    }
  }

  const currentTier = (session?.user as any)?.subscriptionTier ?? "FREE";

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold mb-4">Simple, Transparent Pricing</h1>
        <p className="text-muted-foreground text-lg">Start free. Upgrade when you're ready to go further.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {PLANS.map(plan => (
          <Card key={plan.name} className={cn("p-7 flex flex-col", plan.popular && "border-primary ring-2 ring-primary/20 relative")}>
            {plan.popular && (
              <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary text-white border-0 px-4">Most Popular</Badge>
            )}
            <div className="mb-6">
              <h2 className="text-xl font-bold mb-1">{plan.name}</h2>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-4xl font-extrabold">${plan.price.usd}</span>
                {plan.price.usd > 0 && <span className="text-muted-foreground">/mo</span>}
              </div>
              {plan.price.ghs > 0 && <p className="text-sm text-muted-foreground">≈ GHS {plan.price.ghs}/mo</p>}
              <p className="text-sm text-muted-foreground mt-1">{plan.desc}</p>
            </div>

            <ul className="space-y-2.5 flex-1 mb-6">
              {plan.features.map(f => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>

            <Button
              variant={plan.popular ? "default" : "outline"}
              className="w-full"
              loading={loading === plan.tier}
              onClick={() => handleUpgrade(plan)}
              disabled={currentTier === plan.tier}
            >
              {currentTier === plan.tier ? (
                <><Zap className="w-4 h-4" />Current Plan</>
              ) : plan.cta}
            </Button>
          </Card>
        ))}
      </div>

      <div className="text-center mt-12 text-sm text-muted-foreground">
        <p>Payments processed securely via Stripe (global) · Paystack (Africa)</p>
        <p className="mt-1">Cancel anytime · No long-term contracts</p>
      </div>
    </div>
  );
}
