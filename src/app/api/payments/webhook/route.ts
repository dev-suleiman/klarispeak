import crypto from "crypto";
import {NextRequest, NextResponse} from "next/server";
import {AI_SESSION_PRICING, purchaseAISessions} from "@/lib/ai-sessions";
import {prisma} from "@/lib/db";
import {awardPoints} from "@/lib/points";
import {getPointPurchaseBundle} from "@/lib/points-shop-catalog";

function verifyPaystackSignature(body: string, signature: string | null): boolean {
	const secret = process.env.PAYSTACK_SECRET_KEY;
	if (!secret || !signature) return false;
	const hash = crypto.createHmac("sha512", secret).update(body).digest("hex");
	return hash === signature;
}

/**
 * Single Paystack webhook: shop points, AI session packs, subscription upgrades,
 * and subscription lifecycle. Configure this URL in Paystack (not `/paystack-webhook`).
 */
export async function POST(req: NextRequest) {
	try {
		const body = await req.text();
		const signature = req.headers.get("x-paystack-signature");

		if (!verifyPaystackSignature(body, signature)) {
			console.error("Paystack webhook: invalid signature");
			return NextResponse.json({error: "Invalid signature"}, {status: 401});
		}

		const payload = JSON.parse(body) as {
			event?: string;
			data?: {
				reference?: string;
				metadata?: Record<string, unknown>;
				amount?: number;
				customer?: {metadata?: Record<string, unknown>};
			};
		};

		const eventName = payload.event;
		const eventData = payload.data ?? {};

		// ── Subscription lifecycle (metadata shape varies by Paystack product) ──
		if (eventName === "subscription.create" || eventName === "subscription.renew") {
			const meta =
				eventData.customer?.metadata ?? eventData.metadata ?? {};
			const userId = meta.userId as string | undefined;
			const tier = meta.tier as string | undefined;
			if (userId && (tier === "PRO" || tier === "COACH")) {
				await prisma.user.update({
					where: {id: userId},
					data: {subscriptionTier: tier},
				});
			}
			return NextResponse.json({received: true});
		}

		if (eventName === "subscription.disable") {
			const meta =
				eventData.customer?.metadata ?? eventData.metadata ?? {};
			const userId = meta.userId as string | undefined;
			if (userId) {
				await prisma.user.update({
					where: {id: userId},
					data: {subscriptionTier: "FREE"},
				});
			}
			return NextResponse.json({received: true});
		}

		if (eventName !== "charge.success") {
			return NextResponse.json({received: true});
		}

		const reference =
			typeof eventData.reference === "string" ? eventData.reference : undefined;
		const metadata = (eventData.metadata ?? {}) as Record<string, unknown>;
		const amountRaw = eventData.amount;
		const paidMinor = Number(amountRaw);

		const userId = metadata.userId as string | undefined;
		const type = metadata.type as string | undefined;
		const bundleType = metadata.bundleType as string | undefined;
		const tier = metadata.tier as string | undefined;

		if (reference) {
			const existingPayment = await prisma.paymentRecord.findUnique({
				where: {paystackReference: reference},
			});
			if (existingPayment) {
				return NextResponse.json({message: "Payment already processed"});
			}
		}

		if (type === "ai_sessions" && userId && bundleType && reference) {
			if (!(bundleType in AI_SESSION_PRICING)) {
				console.warn("Paystack ai_sessions: invalid bundle", bundleType);
				return NextResponse.json({message: "Ignored invalid AI bundle"});
			}
			const key = bundleType as keyof typeof AI_SESSION_PRICING;
			const expectedMinor = Math.round(AI_SESSION_PRICING[key].price * 100);
			if (!Number.isFinite(paidMinor) || paidMinor !== expectedMinor) {
				console.error("Paystack ai_sessions: amount mismatch", {
					paidMinor,
					expectedMinor,
					bundleType,
				});
				return NextResponse.json({message: "Amount mismatch — not awarding"});
			}

			const purchase = await purchaseAISessions(userId, key);
			await prisma.paymentRecord.create({
				data: {
					userId,
					paystackReference: reference,
					amount: paidMinor / 100,
					type: "ai_sessions",
					metadata: {
						bundleType,
						quantity: purchase.quantity,
						expiresAt: purchase.expiresAt.toISOString(),
					},
					status: "completed",
				},
			});
			console.log(
				`✅ AI sessions awarded: ${purchase.quantity} for user ${userId}`,
			);
			return NextResponse.json({message: "Webhook processed"});
		}

		if (type === "points" && userId && bundleType && reference) {
			const bundle = getPointPurchaseBundle(bundleType);
			if (!bundle) {
				console.warn("Paystack points: unknown bundleType", bundleType);
				return NextResponse.json({message: "Ignored unknown points bundle"});
			}

			const expectedMinor = Math.round(bundle.priceUsd * 100);
			if (!Number.isFinite(paidMinor) || paidMinor !== expectedMinor) {
				console.error("Paystack points: amount mismatch", {
					paidMinor,
					expectedMinor,
					bundleType,
				});
				return NextResponse.json({message: "Amount mismatch — not awarding"});
			}

			const pointsToAward = bundle.points;
			const result = await awardPoints(
				userId,
				pointsToAward,
				"PURCHASE",
				`Purchased ${bundle.id} bundle via Paystack`,
			);

			await prisma.paymentRecord.create({
				data: {
					userId,
					paystackReference: reference,
					amount: paidMinor / 100,
					type: "points",
					metadata: {
						bundleType: bundle.id,
						pointsAwarded: pointsToAward,
						newBalance: result.newBalance,
					},
					status: "completed",
				},
			});
			console.log(`✅ Points awarded: ${pointsToAward} for user ${userId}`);
			return NextResponse.json({message: "Webhook processed"});
		}

		// Subscription / plan upgrade: `create-checkout` sends userId + tier (no `type`);
		// explicit `type: "subscription"` is also supported.
		if (
			userId &&
			(tier === "PRO" || tier === "COACH") &&
			(!type || type === "subscription")
		) {
			await prisma.user.update({
				where: {id: userId},
				data: {subscriptionTier: tier},
			});
			if (reference) {
				await prisma.paymentRecord.create({
					data: {
						userId,
						paystackReference: reference,
						amount: Number.isFinite(paidMinor) ? paidMinor / 100 : 0,
						type: "subscription",
						metadata: {tier},
						status: "completed",
					},
				});
			}
			console.log(`✅ Subscription tier set to ${tier} for user ${userId}`);
			return NextResponse.json({message: "Webhook processed"});
		}

		return NextResponse.json({received: true});
	} catch (err: unknown) {
		console.error("Paystack webhook error:", err);
		const message = err instanceof Error ? err.message : "Webhook error";
		return NextResponse.json({error: message}, {status: 500});
	}
}
