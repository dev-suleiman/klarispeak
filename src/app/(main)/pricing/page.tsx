"use client";
import {useState} from "react";
import Link from "next/link";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import {CheckCircle, Zap} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {useToast} from "@/components/ui/toast";
import {cn} from "@/lib/utils";
import {PRO_AI_MONTHLY_SOFT_CAP, FREE_LIVE_HOST_SESSIONS_CAP, FREE_LIVE_HOST_ROLLING_WINDOW_DAYS, FREE_LIVE_MAX_DURATION_MINUTES, PRO_LIVE_HOST_SESSIONS_CAP} from "@/lib/subscription-config";
import {WELCOME_POINTS} from "@/lib/points-economy";
import {AI_SESSION_PRICING} from "@/lib/ai-sessions";
import {POINT_PURCHASE_BUNDLES} from "@/lib/points-shop-catalog";

const PLANS = [
	{
		name: "Free",
		price: {usd: 0, ghs: 0},
		desc: "Guided rehearsal + compact coaching",
		features: [
			"Completed run = one studio recording you submit for analysis (live transcript + WPM & fillers on every run before submit)",
			"5 completed runs / month (30-day reset), each with a compact written insight (fast model, 2 focus areas)",
			"Optional camera for your own preview; coaching is transcript-first—not body-language or facial scoring",
			`Live video: up to ${FREE_LIVE_HOST_SESSIONS_CAP} hosted sessions / ${FREE_LIVE_HOST_ROLLING_WINDOW_DAYS} days, ${FREE_LIVE_MAX_DURATION_MINUTES} min each (points on create); join as audience to earn`,
			"Hub shows your 10 most recent practice sessions",
			`${WELCOME_POINTS} welcome points · Shop packs visible after sign-in`,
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
			"Everything in Free, plus a full coaching report (deeper debrief & 3+ improvements) on each completed run",
			"Audio-aware pause analysis when you submit a recording URL",
			`${PRO_AI_MONTHLY_SOFT_CAP} completed runs / 30 days (fair use) + Shop packs for busy months`,
			`Hosted live sessions: up to ${PRO_LIVE_HOST_SESSIONS_CAP} new rooms / ${FREE_LIVE_HOST_ROLLING_WINDOW_DAYS} days (10–15 min, no points to host) · up to 8 audience members`,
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

			<div className="mx-auto mb-10 max-w-2xl rounded-xl border border-border/60 bg-muted/20 p-5 text-center text-sm text-muted-foreground">
				<p className="text-foreground/90">
					<strong className="text-foreground">Runs vs. insights:</strong>{" "}
					Every time you open the studio you get live transcript, WPM,
					and filler tracking. When you stop and submit, that counts as
					one{" "}
					<strong className="text-foreground">completed run</strong>{" "}
					and uses one slot from your monthly included debriefs (5 on
					Free, {PRO_AI_MONTHLY_SOFT_CAP} fair-use on Pro). Same
					action—no separate &quot;session&quot; and &quot;insight&quot;
					product to puzzle over.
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

			<div className="mx-auto mt-14 max-w-3xl">
				<h2 className="mb-2 text-center text-xl font-bold">
					Shop top-ups (USD, Paystack at checkout)
				</h2>
				<p className="mb-6 text-center text-sm text-muted-foreground">
					The Shop lives in the app after you sign in. Here is what you
					can buy—same prices in-app. Need more completed AI runs or
					points for live hosting on Free? Grab a pack.
				</p>
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="rounded-xl border border-border/60 bg-card p-5">
						<p className="mb-3 text-sm font-semibold">
							Extra completed AI runs
						</p>
						<ul className="space-y-2 text-sm text-muted-foreground">
							{(Object.values(AI_SESSION_PRICING) as readonly {quantity: number; price: number}[]).map(
								(row) => (
									<li
										key={row.quantity}
										className="flex justify-between gap-2"
									>
										<span>
											{row.quantity} run
											{row.quantity > 1 ? "s" : ""}
										</span>
										<span className="tabular-nums text-foreground">
											${row.price.toFixed(2)}
										</span>
									</li>
								),
							)}
						</ul>
					</div>
					<div className="rounded-xl border border-border/60 bg-card p-5">
						<p className="mb-3 text-sm font-semibold">Point packs</p>
						<ul className="space-y-2 text-sm text-muted-foreground">
							{POINT_PURCHASE_BUNDLES.map((b) => (
								<li
									key={b.id}
									className="flex justify-between gap-2"
								>
									<span>
										{b.points} pts — {b.label}
									</span>
									<span className="tabular-nums text-foreground">
										${b.priceUsd.toFixed(2)}
									</span>
								</li>
							))}
						</ul>
					</div>
				</div>
				<p className="mt-4 text-center text-xs text-muted-foreground">
					<Link href="/register" className="underline hover:text-foreground">
						Create a free account
					</Link>{" "}
					then open <span className="text-foreground/80">Shop</span>{" "}
					from the nav to purchase.
				</p>
			</div>

			<div className="mx-auto mt-12 max-w-3xl rounded-xl border border-border/60 bg-muted/30 p-6 text-center text-sm text-muted-foreground">
				<p>
					<strong className="text-foreground">Fair use:</strong> Pro
					includes {PRO_AI_MONTHLY_SOFT_CAP} completed studio runs per
					rolling 30-day window—each with a full written debrief. Busy
					month? Add a pack from the Shop.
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
