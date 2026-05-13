import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  checkAISessionAvailable,
  consumeAISession,
  getSessionsRemaining,
} from "@/lib/ai-sessions";
import { PRO_AI_MONTHLY_SOFT_CAP } from "@/lib/subscription-config";
import { generateCoachingReport } from "@/lib/claude-ai";

const schema = z.object({
  topic: z.string().min(2).max(120),
  durationSecs: z.number().int().min(30),
  transcriptRaw: z.string().min(10),
  audioUrl: z.string().url().optional(),
  wordCount: z.number().int().min(1).optional(),
  avgWpm: z.number().min(1).optional(),
  fillerWords: z.record(z.number()).optional(),
  pauseCount: z.number().int().min(0).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Check if AI session is available (free, Pro unlimited, or purchased)
    const available = await checkAISessionAvailable(session.user.id);
    if (!available) {
      const tier = user.subscriptionTier;
      const message =
        tier === "PRO"
          ? `You've used your ${PRO_AI_MONTHLY_SOFT_CAP} included Pro AI sessions in the last 30 days. Add session packs from the Shop, or wait until older sessions roll out of the 30-day window.`
          : tier === "COACH"
            ? "No AI session allowance found. Contact support if this looks wrong."
            : "No AI sessions available. Upgrade to Pro, buy packs in the Shop, or wait for your monthly free reset.";
      return NextResponse.json(
        {
          error: "No AI sessions available",
          message,
          action: "PURCHASE_REQUIRED",
        },
        { status: 402 }
      );
    }

    // Get previous score for context
    const lastReport = await prisma.aIReport.findFirst({
      where: { aiSession: { userId: session.user.id } },
      orderBy: { createdAt: "desc" },
      select: { overallScore: true },
    });

    // Generate report with real pause analysis if audio URL provided
    const report = await generateCoachingReport(
      data.transcriptRaw,
      data.topic,
      data.durationSecs,
      data.audioUrl,
      lastReport?.overallScore ?? undefined
    );

    // Create AI session record
    const aiSession = await prisma.aISession.create({
      data: {
        userId: session.user.id,
        topic: data.topic,
        durationSecs: data.durationSecs,
        transcriptRaw: data.transcriptRaw,
        audioUrl: data.audioUrl,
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

    // Consume one AI session
    const consumption = await consumeAISession(session.user.id);

    // Get remaining sessions
    const remaining = await getSessionsRemaining(session.user.id);

    return NextResponse.json(
      {
        success: true,
        data: aiSession,
        consumption,
        remaining,
      },
      { status: 201 }
    );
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

  const remaining = await getSessionsRemaining(session.user.id);

  return NextResponse.json({ success: true, data: sessions, remaining });
}
