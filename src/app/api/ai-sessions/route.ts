import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import type {Prisma} from "@prisma/client";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {
	checkAISessionAvailable,
	consumeAISession,
	getSessionsRemaining,
} from "@/lib/ai-sessions";
import {reportTierForSubscription} from "@/lib/ai-report-tier";
import {
	FREE_AI_HISTORY_LIST_LIMIT,
	PRO_AI_HISTORY_LIST_LIMIT,
	PRO_AI_MONTHLY_SOFT_CAP,
} from "@/lib/subscription-config";
import {generateCoachingReport} from "@/lib/claude-ai";

/** ~12–15 min dense speech in characters; blocks paste-bomb token spend. */
const TRANSCRIPT_RAW_MAX = 32_000;
/** Studio sessions should not claim multi-hour runs (abuse / bad client). */
const DURATION_SECS_MAX = 20 * 60;

const schema = z.object({
	topic: z.string().min(2).max(120),
	durationSecs: z.number().int().min(30).max(DURATION_SECS_MAX),
	transcriptRaw: z.string().min(10).max(TRANSCRIPT_RAW_MAX),
	audioUrl: z.string().url().optional(),
	wordCount: z.number().int().min(0).optional(),
	avgWpm: z.number().min(0).optional(),
	fillerWords: z.record(z.number()).optional(),
	pauseCount: z.number().int().min(0).optional(),
});

export async function POST(req: NextRequest) {
	const session = await auth();
	if (!session?.user?.id)
		return NextResponse.json({error: "Unauthorized"}, {status: 401});

	try {
		const body = await req.json();
		const data = schema.parse(body);

		const user = await prisma.user.findUnique({where: {id: session.user.id}});
		if (!user)
			return NextResponse.json({error: "User not found"}, {status: 404});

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
				{status: 402},
			);
		}

		const lastReport = await prisma.aIReport.findFirst({
			where: {aiSession: {userId: session.user.id}},
			orderBy: {createdAt: "desc"},
			select: {overallScore: true},
		});

		const reportTier = reportTierForSubscription(user.subscriptionTier);
		const kind = reportTier === "COMPACT" ? "compact" : "full";

		const report = await generateCoachingReport(
			data.transcriptRaw,
			data.topic,
			data.durationSecs,
			{
				kind,
				audioUrl: kind === "full" ? data.audioUrl : undefined,
				historicalAvgScore: lastReport?.overallScore ?? undefined,
			},
		);

		// `reportTier` exists in schema + DB; generated Prisma types can lag in CI if `prisma generate` was skipped.
		const reportCreate = {
			reportTier,
			overallScore: report.overallScore,
			paceScore: report.paceScore,
			clarityScore: report.clarityScore,
			confidenceScore: report.confidenceScore,
			engagementScore: report.engagementScore,
			avgWpm: report.avgWpm,
			fillerWordCount: report.fillerWordCount,
			fillerWordBreakdown: report.fillerWordBreakdown as Prisma.InputJsonValue,
			pauseAnalysis: report.pauseAnalysis as Prisma.InputJsonValue,
			coachNote: report.coachNote,
			improvements: report.improvements as Prisma.InputJsonValue,
		} as unknown as Prisma.AIReportCreateWithoutAiSessionInput;

		const aiSession = await prisma.aISession.create({
			data: {
				userId: session.user.id,
				topic: data.topic,
				durationSecs: data.durationSecs,
				transcriptRaw: data.transcriptRaw,
				audioUrl: data.audioUrl,
				status: "completed",
				report: {create: reportCreate},
			},
			include: {report: true},
		});

		const consumption = await consumeAISession(session.user.id);

		const remaining = await getSessionsRemaining(session.user.id);

		return NextResponse.json(
			{
				success: true,
				data: aiSession,
				consumption,
				remaining,
				reportTier,
			},
			{status: 201},
		);
	} catch (err) {
		if (err instanceof z.ZodError)
			return NextResponse.json(
				{error: err.errors[0]?.message ?? "Invalid input"},
				{status: 400},
			);
		console.error("AI session error:", err);
		const message =
			err instanceof Error ? err.message : "Unknown error";
		const missingAnthropicKey = message.includes("ANTHROPIC_API_KEY");
		const lower = message.toLowerCase();
		const upstreamDetail =
			missingAnthropicKey ||
			lower.includes("not_found") ||
			lower.includes("model:") ||
			lower.includes("invalid_request") ||
			lower.includes("permission_denied") ||
			lower.includes("authentication") ||
			lower.includes("billing") ||
			lower.includes("credit") ||
			lower.includes("rate limit") ||
			lower.includes("429") ||
			lower.includes("403") ||
			lower.includes("401");
		const safeDetail =
			upstreamDetail || process.env.NODE_ENV === "development"
				? message.slice(0, 400)
				: undefined;
		return NextResponse.json(
			{
				error: missingAnthropicKey
					? "Coaching service is not configured"
					: "Failed to generate coaching report",
				detail: safeDetail,
			},
			{status: missingAnthropicKey ? 503 : 500},
		);
	}
}

export async function GET() {
	const session = await auth();
	if (!session?.user?.id)
		return NextResponse.json({error: "Unauthorized"}, {status: 401});

	const user = await prisma.user.findUnique({
		where: {id: session.user.id},
		select: {subscriptionTier: true},
	});
	if (!user)
		return NextResponse.json({error: "User not found"}, {status: 404});

	const take =
		user.subscriptionTier === "FREE"
			? FREE_AI_HISTORY_LIST_LIMIT
			: PRO_AI_HISTORY_LIST_LIMIT;

	const [total, sessions] = await prisma.$transaction([
		prisma.aISession.count({where: {userId: session.user.id}}),
		prisma.aISession.findMany({
			where: {userId: session.user.id},
			include: {report: true},
			orderBy: {createdAt: "desc"},
			take,
		}),
	]);

	const remaining = await getSessionsRemaining(session.user.id);

	return NextResponse.json({
		success: true,
		data: sessions,
		remaining,
		history: {
			total,
			shown: sessions.length,
			cap: take,
			truncated: total > take,
		},
	});
}
