import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deductPoints } from "@/lib/points";
import { generateCoachingReport } from "@/lib/claude-ai";

const schema = z.object({
  topic: z.string().min(2).max(120),
  durationSecs: z.number().int().min(30),
  transcriptRaw: z.string().min(10),
  wordCount: z.number().int().min(1),
  avgWpm: z.number().min(1),
  fillerWords: z.record(z.number()),
  pauseCount: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Free tier: 1 AI session/month, extra costs 40 pts
    if (user.subscriptionTier === "FREE") {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const monthSessions = await prisma.aISession.count({
        where: { userId: session.user.id, createdAt: { gte: monthStart } },
      });
      if (monthSessions >= 5) {
        if (user.pointsBalance < 40) {
          return NextResponse.json(
            { error: "Free monthly AI session used. Need 40 pts for an extra session." },
            { status: 402 }
          );
        }
        await deductPoints(session.user.id, 40, "AI_SESSION_COST", "Extra AI practice session");
      }
    }

    // Get previous score for context
    const lastReport = await prisma.aIReport.findFirst({
      where: { aiSession: { userId: session.user.id } },
      orderBy: { createdAt: "desc" },
      select: { overallScore: true },
    });

    // Generate report — uses claude-ai.ts signature: (transcript, topic, durationSecs, historicalAvgScore?)
    const report = await generateCoachingReport(
      data.transcriptRaw,
      data.topic,
      data.durationSecs,
      lastReport?.overallScore ?? undefined
    );

    const aiSession = await prisma.aISession.create({
      data: {
        userId: session.user.id,
        topic: data.topic,
        durationSecs: data.durationSecs,
        transcriptRaw: data.transcriptRaw,
        status: "completed",
        report: {
          create: {
            overallScore: report.overallScore,
            paceScore: report.paceScore,
            clarityScore: report.clarityScore,
            confidenceScore: report.confidenceScore,
            engagementScore: report.engagementScore,
            avgWpm: report.avgWpm,
            fillerWordCount: report.fillerWordCount,
            fillerWordBreakdown: report.fillerWordBreakdown as any,
            pauseAnalysis: report.pauseAnalysis as any,
            coachNote: report.coachNote,
            improvements: report.improvements as any,
          },
        },
      },
      include: { report: true },
    });

    return NextResponse.json({ success: true, data: aiSession }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError)
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    console.error("AI session error:", err);
    return NextResponse.json({ error: "Failed to generate coaching report" }, { status: 500 });
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sessions = await prisma.aISession.findMany({
    where: { userId: session.user.id },
    include: { report: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ success: true, data: sessions });
}
