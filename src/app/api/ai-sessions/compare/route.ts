import {NextRequest, NextResponse} from "next/server";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";

function isProish(tier: string) {
	return tier === "PRO" || tier === "COACH";
}

export async function GET(req: NextRequest) {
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
			{error: "Compare is a Pro feature."},
			{status: 403},
		);
	}

	const {searchParams} = new URL(req.url);
	const idA = searchParams.get("idA");
	const idB = searchParams.get("idB");
	if (!idA || !idB || idA === idB) {
		return NextResponse.json(
			{error: "Provide two different session ids: idA and idB"},
			{status: 400},
		);
	}

	const [a, b] = await prisma.$transaction([
		prisma.aISession.findFirst({
			where: {id: idA, userId: session.user.id},
			include: {report: true},
		}),
		prisma.aISession.findFirst({
			where: {id: idB, userId: session.user.id},
			include: {report: true},
		}),
	]);

	if (!a?.report || !b?.report) {
		return NextResponse.json(
			{error: "One or both sessions were not found or have no report yet."},
			{status: 404},
		);
	}

	// Prisma client types may lag schema until `prisma generate`; row always has reportTier in DB.
	type ReportRow = {
		reportTier?: "COMPACT" | "FULL";
		overallScore: number;
		coachNote: string;
		improvements: unknown;
	};
	const ra = a.report as ReportRow;
	const rb = b.report as ReportRow;

	return NextResponse.json({
		success: true,
		data: {
			a: {
				id: a.id,
				topic: a.topic,
				createdAt: a.createdAt,
				reportTier: ra.reportTier ?? "FULL",
				overallScore: ra.overallScore,
				coachNote: ra.coachNote,
				improvements: ra.improvements,
			},
			b: {
				id: b.id,
				topic: b.topic,
				createdAt: b.createdAt,
				reportTier: rb.reportTier ?? "FULL",
				overallScore: rb.overallScore,
				coachNote: rb.coachNote,
				improvements: rb.improvements,
			},
		},
	});
}
