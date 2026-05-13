import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteDailyRoom } from "@/lib/daily";
import { awardPoints } from "@/lib/points";
import {
  SESSION_ATTENDANCE_FULL_PTS,
  SESSION_ATTENDANCE_PARTIAL_PTS,
} from "@/lib/points-economy";

async function deleteDailyRoomIfPresent(roomName: string | null | undefined) {
  if (!roomName) return;
  try {
    await deleteDailyRoom(roomName);
  } catch (e) {
    console.error("deleteDailyRoom:", e);
  }
}

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const s = await prisma.presentationSession.findUnique({
    where: { id: params.id },
    include: { participants: { include: { user: true } } },
  });
  if (!s || s.presenterId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (s.status === "COMPLETED" || s.status === "CANCELLED") {
    return NextResponse.json({ success: true, alreadyEnded: true });
  }

  if (s.status !== "LIVE" && s.status !== "SCHEDULED") {
    return NextResponse.json({ error: "Session cannot be ended from this state" }, { status: 400 });
  }

  const endedAt = new Date();

  // Never started (still scheduled): close without attendance math — frees hosts stuck without going LIVE.
  if (s.status === "SCHEDULED") {
    await prisma.presentationSession.update({
      where: { id: params.id },
      data: { status: "COMPLETED", endedAt },
    });
    await deleteDailyRoomIfPresent(s.dailyRoomName);
    return NextResponse.json({ success: true, endedAs: "SCHEDULED" });
  }

  const startedAt = s.startedAt ?? new Date(Date.now() - s.durationMinutes * 60 * 1000);
  const actualDurationMs = Math.max(endedAt.getTime() - startedAt.getTime(), 1);

  // Award points to participants based on attendance
  const pointsAwards = [];
  for (const participant of s.participants) {
    const joinMs = participant.joinedAt.getTime();
    const leftMs = participant.leftAt?.getTime() ?? endedAt.getTime();
    const attendedMs = Math.max(0, leftMs - joinMs);
    const attendancePct = Math.min(100, (attendedMs / actualDurationMs) * 100);

    let pointsEarned = 0;
    let description = "";
    if (attendancePct >= 70) {
      pointsEarned = SESSION_ATTENDANCE_FULL_PTS;
      description = `Full attendance: ${s.title}`;
    } else if (attendancePct >= 40) {
      pointsEarned = SESSION_ATTENDANCE_PARTIAL_PTS;
      description = `Partial attendance: ${s.title}`;
    }

    if (pointsEarned > 0 && s.participants.length >= 2) {
      pointsAwards.push(
        prisma.sessionParticipant.update({
          where: { id: participant.id },
          data: { leftAt: endedAt, attendancePct, pointsEarned },
        }),
        awardPoints(participant.userId, pointsEarned, "SESSION_ATTENDANCE", description, s.id)
      );
    } else {
      pointsAwards.push(
        prisma.sessionParticipant.update({
          where: { id: participant.id },
          data: { leftAt: endedAt, attendancePct },
        })
      );
    }
  }

  await Promise.all([
    prisma.presentationSession.update({
      where: { id: params.id },
      data: { status: "COMPLETED", endedAt },
    }),
    ...pointsAwards,
  ]);

  await deleteDailyRoomIfPresent(s.dailyRoomName);

  return NextResponse.json({ success: true });
}
