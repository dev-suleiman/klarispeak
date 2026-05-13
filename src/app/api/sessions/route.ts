import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deductPoints } from "@/lib/points";
import { createDailyRoom } from "@/lib/daily";
import { calculatePointsCost, generateInviteCode } from "@/lib/utils";
import {
  FREE_LIVE_MAX_DURATION_MINUTES,
  FREE_LIVE_HOST_SESSIONS_CAP,
  FREE_LIVE_HOST_ROLLING_WINDOW_DAYS,
  PRO_LIVE_HOST_SESSIONS_CAP,
} from "@/lib/subscription-config";
import {
  countHostedLiveSessionsInWindow,
  dailyRoomTtlSeconds,
} from "@/lib/live-host-limits";

const createSchema = z.object({
  title: z.string().min(5).max(120),
  topic: z.string().min(2).max(60),
  description: z.string().max(500).optional(),
  durationMinutes: z.number().int().min(10).max(15),
  maxAudienceSize: z.number().int().min(2).max(8),
  scheduledAt: z.string().datetime(),
  isPrivate: z.boolean().optional().default(false),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const topic = searchParams.get("topic");
  const search = searchParams.get("q");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 12;

  const where: any = {};
  if (status && status !== "all") where.status = status.toUpperCase();
  if (topic) where.topic = { contains: topic, mode: "insensitive" };
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { presenter: { name: { contains: search, mode: "insensitive" } } },
    ];
  }
  // Don't show cancelled by default
  if (!where.status) where.status = { not: "CANCELLED" };

  const [sessions, total] = await Promise.all([
    prisma.presentationSession.findMany({
      where,
      include: {
        presenter: { select: { id: true, name: true, avatarUrl: true } },
        _count: { select: { participants: true, feedback: true } },
      },
      orderBy: [
        { status: "asc" }, // LIVE first (alphabetically LIVE < SCHEDULED)
        { scheduledAt: "asc" },
      ],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.presentationSession.count({ where }),
  ]);

  return NextResponse.json({
    success: true,
    data: { sessions, total, page, pages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });

    if (user.subscriptionTier === "FREE") {
      if (data.durationMinutes > FREE_LIVE_MAX_DURATION_MINUTES) {
        return NextResponse.json(
          {
            success: false,
            error: `Free plan allows up to ${FREE_LIVE_MAX_DURATION_MINUTES} minutes per live session. Upgrade to Pro for 15-minute slots.`,
          },
          { status: 403 }
        );
      }
      const hostedInWindow = await countHostedLiveSessionsInWindow(user.id);
      if (hostedInWindow >= FREE_LIVE_HOST_SESSIONS_CAP) {
        return NextResponse.json(
          {
            success: false,
            error: `Free plan: you can host up to ${FREE_LIVE_HOST_SESSIONS_CAP} live sessions per ${FREE_LIVE_HOST_ROLLING_WINDOW_DAYS} days (video usage). Upgrade to Pro for a higher hosting allowance.`,
          },
          { status: 403 }
        );
      }
    }

    if (user.subscriptionTier === "PRO") {
      const hostedInWindow = await countHostedLiveSessionsInWindow(user.id);
      if (hostedInWindow >= PRO_LIVE_HOST_SESSIONS_CAP) {
        return NextResponse.json(
          {
            success: false,
            error: `Pro plan: you can create up to ${PRO_LIVE_HOST_SESSIONS_CAP} hosted live sessions per ${FREE_LIVE_HOST_ROLLING_WINDOW_DAYS} days (keeps video infrastructure sustainable). Older rows roll off as they age out of the window.`,
          },
          { status: 403 }
        );
      }
    }

    const pointsCost = calculatePointsCost(data.durationMinutes, data.maxAudienceSize);

    if (user.subscriptionTier === "FREE" && user.pointsBalance < pointsCost) {
      return NextResponse.json(
        {
          success: false,
          error: `Insufficient points. Need ${pointsCost}, have ${user.pointsBalance}.`,
        },
        { status: 402 }
      );
    }

    // Create Daily.co room
    let dailyRoomName: string | undefined;
    let dailyRoomUrl: string | undefined;
    try {
      const room = await createDailyRoom(
        session.user.id + "-" + Date.now(),
        dailyRoomTtlSeconds(user.subscriptionTier, data.durationMinutes)
      );
      dailyRoomName = room.name;
      dailyRoomUrl = room.url;
    } catch {
      // Continue without video room for development
    }

    const presentation = await prisma.presentationSession.create({
      data: {
        presenterId: session.user.id,
        title: data.title,
        topic: data.topic,
        description: data.description,
        durationMinutes: data.durationMinutes,
        maxAudienceSize: data.maxAudienceSize,
        scheduledAt: new Date(data.scheduledAt),
        presenterTimezone: user.userTimezone,
        isPrivate: data.isPrivate,
        inviteCode: data.isPrivate ? generateInviteCode() : undefined,
        dailyRoomName,
        dailyRoomUrl,
        pointsCost,
      },
    });

    if (user.subscriptionTier === "FREE") {
      await deductPoints(
        session.user.id,
        pointsCost,
        "SESSION_CREATED",
        `Created session: ${data.title}`,
        presentation.id
      );
    }

    return NextResponse.json({ success: true, data: presentation }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: error.errors[0].message }, { status: 400 });
    }
    if (error instanceof Error && error.message.includes("Insufficient points")) {
      return NextResponse.json({ success: false, error: error.message }, { status: 402 });
    }
    console.error("Create session error:", error);
    return NextResponse.json({ success: false, error: "Failed to create session" }, { status: 500 });
  }
}
