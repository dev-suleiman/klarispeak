import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const s = await prisma.presentationSession.findUnique({ where: { id: params.id } });
  if (!s || s.presenterId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (s.status !== "SCHEDULED") return NextResponse.json({ error: "Session already started" }, { status: 400 });

  const updated = await prisma.presentationSession.update({
    where: { id: params.id },
    data: { status: "LIVE", startedAt: new Date() },
  });

  return NextResponse.json({ success: true, data: updated });
}
