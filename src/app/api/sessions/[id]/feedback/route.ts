import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { awardPoints } from "@/lib/points";
import {
  FEEDBACK_BASE_PTS,
  FEEDBACK_QUALITY_BONUS_PTS,
} from "@/lib/points-economy";

const schema = z.object({
  confidenceRating: z.number().int().min(1).max(5),
  clarityRating: z.number().int().min(1).max(5),
  engagementRating: z.number().int().min(1).max(5),
  paceRating: z.number().int().min(1).max(5),
  whatWorked: z.string().min(10).max(500),
  whatToImprove: z.string().min(10).max(500),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const s = await prisma.presentationSession.findUnique({ where: { id: params.id } });
    if (!s) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    if (s.status !== "COMPLETED") return NextResponse.json({ error: "Session not yet completed" }, { status: 400 });
    if (s.presenterId === session.user.id) return NextResponse.json({ error: "Cannot give feedback to your own session" }, { status: 400 });

    const participation = await prisma.sessionParticipant.findUnique({
      where: { sessionId_userId: { sessionId: params.id, userId: session.user.id } },
    });
    if (!participation || participation.attendancePct < 40) {
      return NextResponse.json({ error: "You must attend at least 40% of the session to give feedback" }, { status: 403 });
    }
    if (participation.hasSubmittedFeedback) {
      return NextResponse.json({ error: "You have already submitted feedback" }, { status: 409 });
    }

    // Simple quality score based on text length
    const textLength = (data.whatWorked?.length ?? 0) + (data.whatToImprove?.length ?? 0);
    const qualityScore = Math.min(1, textLength / 100);

    const feedback = await prisma.feedback.create({
      data: {
        sessionId: params.id,
        audienceMemberId: session.user.id,
        ...data,
        qualityScore,
      },
    });

    // Mark feedback submitted
    await prisma.sessionParticipant.update({
      where: { id: participation.id },
      data: { hasSubmittedFeedback: true },
    });

    let pointsEarned = FEEDBACK_BASE_PTS;
    const { newBalance } = await awardPoints(
      session.user.id, pointsEarned, "FEEDBACK_SUBMITTED",
      `Feedback for: ${s.title}`, s.id
    );

    if (qualityScore >= 0.8 && (data.whatWorked?.length ?? 0) > 30) {
      pointsEarned += FEEDBACK_QUALITY_BONUS_PTS;
      await awardPoints(
        session.user.id,
        FEEDBACK_QUALITY_BONUS_PTS,
        "HIGH_QUALITY_FEEDBACK_BONUS",
        "High-quality feedback bonus",
        s.id,
      );
    }

    return NextResponse.json({ success: true, data: feedback, pointsEarned, newBalance });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    console.error(err);
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();

  const s = await prisma.presentationSession.findUnique({ where: { id: params.id } });
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const feedbackList = await prisma.feedback.findMany({
    where: { sessionId: params.id },
    select: {
      id: true,
      confidenceRating: true,
      clarityRating: true,
      engagementRating: true,
      paceRating: true,
      whatWorked: true,
      whatToImprove: true,
      isMarkedHelpful: true,
      qualityScore: true,
      createdAt: true,
    },
  });

  // Only reveal aggregate if 2+ submissions or is presenter
  const isPresenter = session?.user?.id === s.presenterId;
  if (feedbackList.length < 2 && !isPresenter) {
    return NextResponse.json({ success: true, data: { pending: true, count: feedbackList.length } });
  }

  const avg = (key: keyof typeof feedbackList[0]) =>
    feedbackList.reduce((sum: number, f: any) => sum + (f[key] as number), 0) / feedbackList.length;

  return NextResponse.json({
    success: true,
    data: {
      count: feedbackList.length,
      avgConfidence: avg("confidenceRating"),
      avgClarity: avg("clarityRating"),
      avgEngagement: avg("engagementRating"),
      avgPace: avg("paceRating"),
      feedback: isPresenter ? feedbackList : [],
    },
  });
}
