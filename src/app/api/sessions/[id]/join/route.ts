import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const s = await prisma.presentationSession.findUnique({
    where: { id: params.id },
    include: { _count: { select: { participants: true } } },
  });

  if (!s) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  if (s.status !== "LIVE") return NextResponse.json({ error: "Session is not live" }, { status: 400 });
  if (s.presenterId === session.user.id) return NextResponse.json({ error: "You are the presenter" }, { status: 400 });
  if (s._count.participants >= s.maxAudienceSize) return NextResponse.json({ error: "Session is full" }, { status: 400 });

  // Check daily join limit (anti-abuse)
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayJoins = await prisma.sessionParticipant.count({
    where: { userId: session.user.id, joinedAt: { gte: today } },
  });
  if (todayJoins >= 8) return NextResponse.json({ error: "Daily session join limit reached (8/day)" }, { status: 429 });

  await prisma.sessionParticipant.upsert({
    where: { sessionId_userId: { sessionId: params.id, userId: session.user.id } },
    create: { sessionId: params.id, userId: session.user.id, joinedAt: new Date() },
    update: { joinedAt: new Date(), leftAt: null },
  });

  return NextResponse.json({ success: true });
}
