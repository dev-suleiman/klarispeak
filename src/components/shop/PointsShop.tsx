"use client";
import {useState} from "react";
import {Coins, Check} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {useToast} from "@/components/ui/toast";

const POINT_BUNDLES = [
	{id: "SMALL", points: 5, price: 0.5, label: "Small Bundle", popular: false},
	{
		id: "MEDIUM",
		points: 15,
		price: 1.0,
		label: "Medium Bundle",
		popular: false,
	},
	{id: "LARGE", points: 40, price: 2.0, label: "Large Bundle", popular: true},
	{id: "XL", points: 100, price: 5.0, label: "XL Bundle", popular: false},
];

export function PointsShop() {
	const {addToast} = useToast();
	const [loading, setLoading] = useState<string | null>(null);

	async function handlePurchase(
		bundleId: string,
		price: number,
		points: number,
	) {
		setLoading(bundleId);
		try {
			const res = await fetch("/api/payments/create-points", {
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
				<h2 className="text-2xl font-bold mb-2">Get More Points</h2>
				<p className="text-muted-foreground">
					Points let you create live practice sessions. Free members
					start with 5 points each month.
				</p>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
				{POINT_BUNDLES.map((bundle) => (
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
									{bundle.points}
								</span>
								<span className="text-xs text-muted-foreground">
									points
								</span>
							</div>

							<ul className="space-y-2 mb-6">
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>{bundle.points} points</span>
								</li>
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>Create sessions (2-5 pts each)</span>
								</li>
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>Earn points for attendance</span>
								</li>
								<li className="flex items-center gap-2 text-sm">
									<Check className="w-4 h-4 text-accent" />
									<span>No expiration</span>
								</li>
							</ul>
						</div>

						<Button
							onClick={() =>
								handlePurchase(
									bundle.id,
									bundle.price,
									bundle.points,
								)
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

			<Card className="p-4 bg-green-500/10 border-green-500/20">
				<div className="flex gap-3">
					<Coins className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
					<div className="text-sm">
						<p className="font-semibold text-green-900 mb-1">
							Earn points by attending sessions
						</p>
						<p className="text-green-800">
							Attend live sessions and give good feedback to earn
							points. Each month you get 5 free points just for
							being a member.
						</p>
					</div>
				</div>
			</Card>
		</div>
	);
}
