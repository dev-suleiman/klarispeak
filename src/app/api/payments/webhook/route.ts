import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get("x-paystack-signature");

    // Verify webhook signature using HMAC-SHA512
    if (!signature) {
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 400 }
      );
    }

    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      console.error("PAYSTACK_SECRET_KEY not configured");
      return NextResponse.json(
        { error: "Webhook not configured" },
        { status: 500 }
      );
    }

    const hash = crypto
      .createHmac("sha512", secret)
      .update(body)
      .digest("hex");

    if (hash !== signature) {
      console.error("Invalid webhook signature");
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    const event = JSON.parse(body);

    // Handle successful payment
    if (event.event === "charge.success") {
      const data = event.data;
      const metadata = data.metadata || {};
      const userId = metadata.userId;
      const tier = metadata.tier;

      if (userId && (tier === "PRO" || tier === "COACH")) {
        await prisma.user.update({
          where: { id: userId },
          data: { subscriptionTier: tier },
        });
      }
    }

    // Handle subscription renewal
    if (event.event === "subscription.create" || event.event === "subscription.renew") {
      const data = event.data;
      const metadata = data.metadata || {};
      const userId = metadata.userId;
      const tier = metadata.tier;

      if (userId && (tier === "PRO" || tier === "COACH")) {
        await prisma.user.update({
          where: { id: userId },
          data: { subscriptionTier: tier },
        });
      }
    }

    // Handle subscription cancellation
    if (event.event === "subscription.disable") {
      const data = event.data;
      const metadata = data.metadata || {};
      const userId = metadata.userId;

      if (userId) {
        await prisma.user.update({
          where: { id: userId },
          data: { subscriptionTier: "FREE" },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error("Webhook error:", err);
    return NextResponse.json(
      { error: `Webhook error: ${err.message}` },
      { status: 500 }
    );
  }
}
