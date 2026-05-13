import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

const POINT_BUNDLES = {
    SMALL: { points: 5, price: 0.5 },
    MEDIUM: { points: 15, price: 1.0 },
    LARGE: { points: 40, price: 2.0 },
    XL: { points: 100, price: 5.0 },
} as const;

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { bundleType } = await req.json();

        if (!bundleType || !Object.keys(POINT_BUNDLES).includes(bundleType)) {
            return NextResponse.json({ error: "Invalid bundle type" }, { status: 400 });
        }

        const bundle = POINT_BUNDLES[bundleType as keyof typeof POINT_BUNDLES];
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
                amount: Math.round(bundle.price * 100), // Paystack uses cents
                metadata: {
                    userId: user.id,
                    bundleType,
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
    } catch (error: any) {
        console.error("Points purchase error:", error);
        return NextResponse.json({ error: error.message || "Purchase failed" }, { status: 500 });
    }
}
