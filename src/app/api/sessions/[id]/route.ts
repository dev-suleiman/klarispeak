import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const s = await prisma.presentationSession.findUnique({
    where: { id: params.id },
    include: {
      presenter: { select: { id: true, name: true, avatarUrl: true, subscriptionTier: true } },
      _count: { select: { participants: true, feedback: true } },
    },
  });
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: s });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const s = await prisma.presentationSession.findUnique({ where: { id: params.id } });
  if (!s || s.presenterId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const updated = await prisma.presentationSession.update({
    where: { id: params.id },
    data: {
      ...(body.title && { title: body.title }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.status && { status: body.status }),
    },
  });
  return NextResponse.json({ success: true, data: updated });
}
