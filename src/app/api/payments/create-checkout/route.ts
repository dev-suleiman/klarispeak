import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const PLAN_CODES: Record<string, string> = {
  PRO: process.env.PAYSTACK_PRO_PLAN_CODE ?? "",
};

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tier } = await req.json();
  if (tier !== "PRO") {
    return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
  }
  const planCode = PLAN_CODES[tier];
  if (!planCode)
    return NextResponse.json(
      {
        error:
          "Paystack plan code missing. Set PAYSTACK_PRO_PLAN_CODE in your environment.",
      },
      { status: 400 },
    );

  try {
    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: session.user.email,
          plan: planCode,
          callback_url: `${process.env.NEXTAUTH_URL}/dashboard?upgraded=true`,
          metadata: {
            userId: session.user.id,
            tier,
            cancel_action: `${process.env.NEXTAUTH_URL}/pricing`,
          },
        }),
      }
    );

    const data = await response.json();

    if (!data.status) {
      return NextResponse.json({ error: data.message }, { status: 400 });
    }

    return NextResponse.json({ url: data.data.authorization_url });
  } catch (err: any) {
    console.error("Paystack error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}