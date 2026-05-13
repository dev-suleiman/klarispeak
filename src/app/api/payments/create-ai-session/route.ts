import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AI_SESSION_PRICING, purchaseAISessions } from "@/lib/ai-sessions";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { bundleType } = await req.json();

        if (!bundleType || !Object.keys(AI_SESSION_PRICING).includes(bundleType)) {
            return NextResponse.json({ error: "Invalid bundle type" }, { status: 400 });
        }

        const pricing = AI_SESSION_PRICING[bundleType as keyof typeof AI_SESSION_PRICING];
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true, email: true },
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Initialize Paystack transaction
        const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email: user.email,
                amount: Math.round(pricing.price * 100), // Paystack uses cents
                metadata: {
                    userId: user.id,
                    bundleType,
                    type: "ai_sessions",
                },
                callback_url: `${process.env.NEXTAUTH_URL}/shop?success=ai_sessions`,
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
    } catch (error: any) {
        console.error("AI session purchase error:", error);
        return NextResponse.json({ error: error.message || "Purchase failed" }, { status: 500 });
    }
}
