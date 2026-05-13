import {NextResponse} from "next/server";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {format} from "date-fns";

function isProish(tier: string) {
	return tier === "PRO" || tier === "COACH";
}

export async function GET(
	_req: Request,
	{params}: {params: {id: string}},
) {
	const session = await auth();
	if (!session?.user?.id) {
		return NextResponse.json({error: "Unauthorized"}, {status: 401});
	}

	const user = await prisma.user.findUnique({
		where: {id: session.user.id},
		select: {subscriptionTier: true},
	});
	if (!user || !isProish(user.subscriptionTier)) {
		return NextResponse.json(
			{error: "Export is a Pro feature. Upgrade to download full reports."},
			{status: 403},
		);
	}

	const aiSession = await prisma.aISession.findUnique({
		where: {id: params.id},
		include: {report: true},
	});
	if (!aiSession || aiSession.userId !== session.user.id) {
		return NextResponse.json({error: "Not found"}, {status: 404});
	}
	if (!aiSession.report) {
		return NextResponse.json({error: "Report not ready"}, {status: 400});
	}

	const r = aiSession.report;
	const improvements = r.improvements as string[];

	const md = `# KlariSpeak — AI practice report

**Topic:** ${aiSession.topic}  
**Date:** ${format(aiSession.createdAt, "PPpp")}  
**Duration:** ${Math.round(aiSession.durationSecs / 60)} min  
**Report tier:** ${(r as { reportTier?: string }).reportTier ?? "FULL"}

## Scores
- Overall: ${r.overallScore.toFixed(1)} / 100  
- Pace: ${r.paceScore.toFixed(1)}  
- Clarity: ${r.clarityScore.toFixed(1)}  
- Confidence: ${r.confidenceScore.toFixed(1)}  
- Engagement: ${r.engagementScore.toFixed(1)}  
- Avg WPM: ${r.avgWpm.toFixed(0)}  
- Filler words: ${r.fillerWordCount}

## Debrief
${r.coachNote}

## Focus areas
${improvements.map((x, i) => `${i + 1}. ${x}`).join("\n")}
`;

	const safeTopic = aiSession.topic.replace(/[^\w\s-]/g, "").slice(0, 60).trim() || "report";
	const filename = `klarispeak-${safeTopic.replace(/\s+/g, "-").toLowerCase()}.md`;

	return new NextResponse(md, {
		status: 200,
		headers: {
			"Content-Type": "text/markdown; charset=utf-8",
			"Content-Disposition": `attachment; filename="${filename}"`,
		},
	});
}
