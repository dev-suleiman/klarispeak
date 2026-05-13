"use client";
import {useState} from "react";
import {Zap, Check} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {useToast} from "@/components/ui/toast";
import {PRO_AI_MONTHLY_SOFT_CAP} from "@/lib/subscription-config";

const BUNDLES = [
	{
		id: "SINGLE",
		sessions: 1,
		price: 0.5,
		label: "Single Session",
		popular: false,
	},
	{
		id: "BUNDLE_5",
		sessions: 5,
		price: 2.0,
		label: "5 Sessions",
		popular: false,
	},
	{
		id: "BUNDLE_10",
		sessions: 10,
		price: 3.5,
		label: "10 Sessions",
		popular: true,
	},
	{
		id: "BUNDLE_25",
		sessions: 25,
		price: 8.0,
		label: "25 Sessions",
		popular: false,
	},
];

export function AISessionShop() {
	const {addToast} = useToast();
	const [loading, setLoading] = useState<string | null>(null);

	async function handlePurchase(bundleId: string, price: number) {
		setLoading(bundleId);
		try {
			const res = await fetch("/api/payments/create-ai-session", {
				method: "POST",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify({bundleType: bundleId}),
			});

			if (!res.ok)
				throw new Error((await res.json()).error ?? "Purchase failed");

			const data = await res.json();

			// Redirect to checkout immediately
			if (data.checkoutUrl) {
				window.location.href = data.checkoutUrl;
			} else {
				addToast({
					type: "error",
					message: "Failed to initialize payment. Please try again.",
				});
				setLoading(null);
			}
		} catch (err: any) {
			addToast({type: "error", message: err.message});
			setLoading(null);
		}
	}

	return (
		<div className="space-y-6">
			<div>
				<h2 className="text-2xl font-bold mb-2">
					Get More AI Coaching
				</h2>
				<p className="text-muted-foreground">
					Each AI session includes a detailed coaching report with
					pause analysis, clarity assessment, and personalized
					improvements.
				</p>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
				{BUNDLES.map((bundle) => (
					<Card
						key={bundle.id}
						className={`relative p-6 flex flex-col ${bundle.popular ? "ring-2 ring-accent" : ""}`}
					>
						{bundle.popular && (
							<div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-white px-3 py-1 rounded-full text-xs font-semibold">
								Best Value
							</div>
						)}

						<div className="flex-1">
							<h3 className="font-bold text-lg mb-1">
								{bundle.label}
							</h3>
							<p className="text-2xl font-bold mb-4">
								${bundle.price.toFixed(2)}
								<span className="text-xs text-muted-foreground font-normal">
									/bundle
								</span>
							</p>

							<div className="flex items-baseline gap-1 mb-6">
								<span className="text-lg font-bold">
									$
									{(bundle.price / bundle.sessions).toFixed(
										2,
									)}
								</span>
								<span className="text-xs text-muted-foreground">
									per session
								</span>
							</div>

							<ul className="space-y-2 mb-6">
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>
										{bundle.sessions} AI session
										{bundle.sessions > 1 ? "s" : ""}
									</span>
								</li>
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>90-day expiration</span>
								</li>
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>Real pause analysis</span>
								</li>
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>Personalized coaching</span>
								</li>
							</ul>
						</div>

						<Button
							onClick={() =>
								handlePurchase(bundle.id, bundle.price)
							}
							disabled={loading === bundle.id}
							variant={bundle.popular ? "default" : "outline"}
							className="w-full"
						>
							{loading === bundle.id
								? "Processing..."
								: "Buy Now"}
						</Button>
					</Card>
				))}
			</div>

			<Card className="p-4 bg-blue-500/10 border-blue-500/20">
				<div className="flex gap-3">
					<Zap className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
					<div className="text-sm">
						<p className="font-semibold text-blue-900 mb-1">
							Pro includes {PRO_AI_MONTHLY_SOFT_CAP} completed runs / 30
							days (fair use)
						</p>
						<p className="text-blue-800">
							Upgrade to Pro ($9/mo) for that monthly allowance. Packs
							here help if you spike one busy month.
						</p>
					</div>
				</div>
			</Card>
		</div>
	);
}
