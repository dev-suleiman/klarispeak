"use client";
import {useMemo, useState} from "react";
import {Coins, Check} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {useToast} from "@/components/ui/toast";
import {POINT_PURCHASE_BUNDLES} from "@/lib/points-shop-catalog";
import {WELCOME_POINTS} from "@/lib/points-economy";
import {liveSessionPointsCostRange} from "@/lib/utils";

export function PointsShop() {
	const {addToast} = useToast();
	const [loading, setLoading] = useState<string | null>(null);
	const costRange = useMemo(() => liveSessionPointsCostRange(), []);

	async function handlePurchase(bundleId: string) {
		setLoading(bundleId);
		try {
			const res = await fetch("/api/payments/create-points", {
				method: "POST",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify({bundleType: bundleId}),
			});

			const payload = await res.json().catch(() => ({}));
			if (!res.ok) {
				throw new Error(typeof payload.error === "string" ? payload.error : "Purchase failed");
			}

			if (payload.checkoutUrl) {
				window.location.href = payload.checkoutUrl as string;
			} else {
				addToast({
					type: "error",
					message: "Failed to initialize payment. Please try again.",
				});
				setLoading(null);
			}
		} catch (err: unknown) {
			addToast({
				type: "error",
				message: err instanceof Error ? err.message : "Purchase failed",
			});
			setLoading(null);
		}
	}

	return (
		<div className="space-y-6">
			<div>
				<h2 className="text-2xl font-bold mb-1">Points</h2>
				<p className="text-sm text-muted-foreground">
					Free hosts spend points to open a live room (joining is free). Pro hosts don&apos;t. New accounts get{" "}
					<strong className="text-foreground">{WELCOME_POINTS}</strong> to start; earn more by showing up and leaving feedback—or buy a pack (USD, Paystack).
				</p>
			</div>

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
				{POINT_PURCHASE_BUNDLES.map((bundle) => (
					<Card
						key={bundle.id}
						className={`relative flex flex-col p-6 ${bundle.popular ? "ring-2 ring-accent" : ""}`}
					>
						{bundle.popular && (
							<div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white">
								Best value
							</div>
						)}

						<div className="flex-1">
							<h3 className="mb-1 text-lg font-bold">{bundle.label}</h3>
							<p className="mb-4 text-2xl font-bold">
								${bundle.priceUsd.toFixed(2)}
								<span className="text-xs font-normal text-muted-foreground"> / pack</span>
							</p>

							<div className="mb-6 flex items-baseline gap-1">
								<span className="text-lg font-bold">{bundle.points}</span>
								<span className="text-xs text-muted-foreground">points</span>
							</div>

							<ul className="mb-6 space-y-2 text-sm">
								<li className="flex items-center gap-2">
									<Check className="size-4 shrink-0 text-accent" />
									<span>{bundle.points} points after payment</span>
								</li>
								<li className="flex items-center gap-2">
									<Check className="size-4 shrink-0 text-accent" />
									<span>Typical live host cost ~{costRange.min}–{costRange.max} pts</span>
								</li>
							</ul>
						</div>

						<Button
							type="button"
							onClick={() => handlePurchase(bundle.id)}
							disabled={loading === bundle.id}
							variant={bundle.popular ? "default" : "outline"}
							className="w-full"
						>
							{loading === bundle.id ? "Processing…" : "Buy now"}
						</Button>
					</Card>
				))}
			</div>

			<Card className="border-green-500/20 bg-green-500/10 p-4">
				<div className="flex gap-3">
					<Coins className="mt-0.5 size-5 shrink-0 text-green-600" />
					<div className="text-sm">
						<p className="mb-1 font-semibold text-green-900 dark:text-green-100">
							Earn without buying
						</p>
						<p className="text-green-800 dark:text-green-200/90">
							Earn from attendance and feedback on others&apos; live sessions—separate from your monthly included studio debriefs on Free.
						</p>
					</div>
				</div>
			</Card>
		</div>
	);
}
