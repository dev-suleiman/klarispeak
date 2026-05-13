import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);
	const status = searchParams.get("status");
	const statuses = ["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED"] as const;
	const where =
		status &&
		(statuses as readonly string[]).includes(status)
			? {status: status as (typeof statuses)[number]}
			: {};

	const [total, sessions] = await prisma.$transaction([
		prisma.presentationSession.count({where}),
		prisma.presentationSession.findMany({
			where,
			select: {
				id: true,
				title: true,
				topic: true,
				status: true,
				scheduledAt: true,
				startedAt: true,
				endedAt: true,
				pointsCost: true,
				isPrivate: true,
				maxAudienceSize: true,
				createdAt: true,
				presenter: {select: {id: true, email: true, name: true}},
				_count: {select: {participants: true, feedback: true}},
			},
			orderBy: {scheduledAt: "desc"},
			skip,
			take: limit,
		}),
	]);

	return NextResponse.json({
		success: true,
		data: {sessions, total, page, limit},
	});
}
