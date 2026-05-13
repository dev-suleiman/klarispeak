import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { awardPoints } from "@/lib/points";
import { purchaseAISessions } from "@/lib/ai-sessions";
import crypto from "crypto";

export async function POST(req: NextRequest) {
    try {
        // Verify Paystack signature
        const signature = req.headers.get("x-paystack-signature");
        const body = await req.text();

        const hash = crypto
            .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!)
            .update(body)
            .digest("hex");

        if (hash !== signature) {
            return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
        }

        const data = JSON.parse(body);
        const { event, data: eventData } = data;

        if (event === "charge.success") {
            const { reference, metadata, amount } = eventData;
            const { userId, type, bundleType, points } = metadata;

            // Find or create payment record
            const existingPayment = await prisma.paymentRecord.findUnique({
                where: { paystackReference: reference },
            });

            if (existingPayment) {
                return NextResponse.json({ message: "Payment already processed" });
            }

            if (type === "ai_sessions") {
                // Award AI sessions
                const purchase = await purchaseAISessions(
                    userId,
                    bundleType as any
                );

                await prisma.paymentRecord.create({
                    data: {
                        userId,
                        paystackReference: reference,
                        amount: amount / 100, // Convert from cents
                        type: "ai_sessions",
                        metadata: {
                            bundleType,
                            quantity: purchase.quantity,
                            expiresAt: purchase.expiresAt.toISOString(),
                        },
                        status: "completed",
                    },
                });

                console.log(`✅ AI sessions awarded: ${purchase.quantity} sessions for user ${userId}`);
            } else if (type === "points") {
                // Award points
                const result = await awardPoints(
                    userId,
                    points,
                    "PURCHASE",
                    `Purchased ${bundleType} bundle via Paystack`
                );

                await prisma.paymentRecord.create({
                    data: {
                        userId,
                        paystackReference: reference,
                        amount: amount / 100, // Convert from cents
                        type: "points",
                        metadata: {
                            bundleType,
                            pointsAwarded: points,
                            newBalance: result.newBalance,
                        },
                        status: "completed",
                    },
                });

                console.log(`✅ Points awarded: ${points} points for user ${userId}`);
            } else if (type === "subscription") {
                // Handle subscription upgrades
                const { tier } = metadata;
                const normalizedTier =
                    tier === "PRO" || tier === "COACH" ? tier : null;
                if (!normalizedTier) {
                    console.warn("Paystack subscription: invalid tier", tier);
                    return NextResponse.json({ message: "Ignored invalid tier" });
                }

                await prisma.user.update({
                    where: { id: userId },
                    data: { subscriptionTier: normalizedTier },
                });

                await prisma.paymentRecord.create({
                    data: {
                        userId,
                        paystackReference: reference,
                        amount: amount / 100,
                        type: "subscription",
                        metadata: { tier: normalizedTier },
                        status: "completed",
                    },
                });

                console.log(`✅ Subscription upgraded to ${normalizedTier} for user ${userId}`);
            }
        }

        return NextResponse.json({ message: "Webhook processed" });
    } catch (error: any) {
        console.error("Paystack webhook error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
