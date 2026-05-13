import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { getPointPurchaseBundle } from "@/lib/points-shop-catalog";

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { bundleType } = await req.json();
        const bundle = typeof bundleType === "string" ? getPointPurchaseBundle(bundleType) : undefined;

        if (!bundle) {
            return NextResponse.json({ error: "Invalid bundle type" }, { status: 400 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true, email: true },
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        const amountCents = Math.round(bundle.priceUsd * 100);

        const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email: user.email,
                amount: amountCents,
                metadata: {
                    userId: user.id,
                    bundleType: bundle.id,
                    type: "points",
                    points: bundle.points,
                },
                callback_url: `${process.env.NEXTAUTH_URL}/shop?success=points`,
            }),
        });

        const paystackData = await paystackResponse.json();

        if (!paystackData.status) {
            return NextResponse.json({ error: paystackData.message || "Failed to initialize payment" }, { status: 400 });
        }

        return NextResponse.json({
            success: true,
            checkoutUrl: paystackData.data.authorization_url,
            message: `Redirecting to payment...`,
        });
    } catch (error: unknown) {
        console.error("Points purchase error:", error);
        const message = error instanceof Error ? error.message : "Purchase failed";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
