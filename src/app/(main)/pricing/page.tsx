"use client";
import {useState} from "react";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import {CheckCircle, Zap} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {useToast} from "@/components/ui/toast";
import {cn} from "@/lib/utils";
import {PRO_AI_MONTHLY_SOFT_CAP, FREE_LIVE_HOST_SESSIONS_CAP, FREE_LIVE_HOST_ROLLING_WINDOW_DAYS, FREE_LIVE_MAX_DURATION_MINUTES} from "@/lib/subscription-config";
import {WELCOME_POINTS} from "@/lib/points-economy";

const PLANS = [
	{
		name: "Free",
		price: {usd: 0, ghs: 0},
		desc: "Guided rehearsal + compact coaching",
		features: [
			"AI studio: transcript + WPM & filler metrics on every run",
			"Compact AI insight (fast model, 2 focus areas, transcript-based pacing)",
			"5 included AI insights / month (30-day reset) + optional Shop packs",
			`Live video: up to ${FREE_LIVE_HOST_SESSIONS_CAP} hosted sessions / ${FREE_LIVE_HOST_ROLLING_WINDOW_DAYS} days, ${FREE_LIVE_MAX_DURATION_MINUTES} min each (points on create); join as audience to earn`,
			"Hub shows your 10 most recent practice sessions",
			`${WELCOME_POINTS} welcome points`,
		],
		cta: "Get Started Free",
		tier: "FREE",
		popular: false,
	},
	{
		name: "Pro",
		price: {usd: 9, ghs: 122},
		desc: "Full debriefs + hosting + workflow",
		popular: true,
		features: [
			"Everything in Free, plus full coach report (deeper debrief & 3+ improvements)",
			"Audio-aware pause analysis when you submit a recording URL",
			`${PRO_AI_MONTHLY_SOFT_CAP} full AI sessions / 30 days (fair use) + Shop packs`,
			"Unlimited live sessions (10–15 min, no points to host) · up to 8 audience members",
			"Studio history list (50) + compare two takes + download report (.md)",
		],
		cta: "Get Pro",
		tier: "PRO",
	},
] as const;

export default function PricingPage() {
	const {data: session} = useSession();
	const router = useRouter();
	const {addToast} = useToast();
	const [loading, setLoading] = useState<string | null>(null);

	async function handleUpgrade(plan: (typeof PLANS)[number]) {
		if (!session?.user) {
			router.push("/register");
			return;
		}
		if (plan.tier === "FREE") {
			router.push("/dashboard");
			return;
		}
		const currentTier = (session.user as {subscriptionTier?: string})
			.subscriptionTier;
		if (currentTier === plan.tier) {
			addToast({type: "info", message: "You're already on this plan."});
			return;
		}
		setLoading(plan.tier);
		try {
			const res = await fetch("/api/payments/create-checkout", {
				method: "POST",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify({tier: plan.tier}),
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error);
			window.location.href = data.url;
		} catch (err: unknown) {
			addToast({
				type: "error",
				message: err instanceof Error ? err.message : "Checkout failed",
			});
		} finally {
			setLoading(null);
		}
	}

	const currentTier =
		(session?.user as {subscriptionTier?: string} | undefined)
			?.subscriptionTier ?? "FREE";

	return (
		<div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
			<div className="mb-12 text-center">
				<h1 className="mb-4 text-4xl font-extrabold">
					Simple, transparent pricing
				</h1>
				<p className="text-lg text-muted-foreground">
					Start free. Pro adds a large monthly AI allowance for serious
					practice.
				</p>
			</div>

			<div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
				{PLANS.map((plan) => (
					<Card
						key={plan.name}
						className={cn(
							"flex flex-col p-7",
							plan.popular &&
								"relative border-primary ring-2 ring-primary/20",
						)}
					>
						{plan.popular && (
							<Badge className="absolute -top-3 left-1/2 -translate-x-1/2 border-0 gradient-primary px-4 text-white">
								Most popular
							</Badge>
						)}
						<div className="mb-6">
							<h2 className="mb-1 text-xl font-bold">{plan.name}</h2>
							<div className="mb-1 flex items-baseline gap-1">
								<span className="text-4xl font-extrabold">
									${plan.price.usd}
								</span>
								{plan.price.usd > 0 && (
									<span className="text-muted-foreground">/mo</span>
								)}
							</div>
							{plan.price.ghs > 0 && (
								<p className="text-sm text-muted-foreground">
									≈ GHS {plan.price.ghs}/mo
								</p>
							)}
							<p className="mt-1 text-sm text-muted-foreground">
								{plan.desc}
							</p>
						</div>

						<ul className="mb-6 flex-1 space-y-2.5">
							{plan.features.map((f) => (
								<li
									key={f}
									className="flex items-start gap-2.5 text-sm"
								>
									<CheckCircle className="mt-0.5 size-4 shrink-0 text-green-500" />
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
								<>
									<Zap className="size-4" />
									Current plan
								</>
							) : (
								plan.cta
							)}
						</Button>
					</Card>
				))}
			</div>

			<div className="mx-auto mt-12 max-w-3xl rounded-xl border border-border/60 bg-muted/30 p-6 text-center text-sm text-muted-foreground">
				<p>
					<strong className="text-foreground">Fair use:</strong> Pro
					includes {PRO_AI_MONTHLY_SOFT_CAP} completed AI reports per
					rolling 30-day window—enough for daily serious practice. Need
					more in a busy month? Grab a pack in the Shop.
				</p>
				<p className="mt-3">
					Paystack subscriptions use{" "}
					<code className="rounded bg-muted px-1.5 py-0.5 text-xs">
						PAYSTACK_PRO_PLAN_CODE
					</code>{" "}
					(plan must match your Paystack dashboard).
				</p>
			</div>

			<div className="mt-8 text-center text-sm text-muted-foreground">
				<p>Cancel anytime · No long-term contracts</p>
			</div>
		</div>
	);
}
