import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLiveHostingSummary } from "@/lib/live-host-limits";

const updateSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  bio: z.string().max(300).optional(),
  avatarUrl: z.string().url().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true, name: true, email: true, avatarUrl: true, bio: true,
      pointsBalance: true, subscriptionTier: true, role: true, createdAt: true,
      _count: { select: { hostedSessions: true, participations: true, feedbackGiven: true } },
    },
  });

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const recentTransactions = await prisma.pointTransaction.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const liveHosting = await getLiveHostingSummary(session.user.id, user.subscriptionTier);

  return NextResponse.json({ success: true, data: { ...user, recentTransactions, liveHosting } });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const data = updateSchema.parse(body);

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data,
    select: { id: true, name: true, bio: true, avatarUrl: true },
  });

  return NextResponse.json({ success: true, data: updated });
}
