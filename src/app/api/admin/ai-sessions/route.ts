import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);
	const status = searchParams.get("status");
	const where =
		status && status.trim().length > 0
			? {status: {contains: status.trim(), mode: "insensitive" as const}}
			: {};

	const [total, sessions] = await prisma.$transaction([
		prisma.aISession.count({where}),
		prisma.aISession.findMany({
			where,
			select: {
				id: true,
				topic: true,
				durationSecs: true,
				status: true,
				audioUrl: true,
				createdAt: true,
				user: {select: {id: true, email: true, name: true}},
				report: {
					select: {
						overallScore: true,
						avgWpm: true,
						fillerWordCount: true,
						createdAt: true,
					},
				},
			},
			orderBy: {createdAt: "desc"},
			skip,
			take: limit,
		}),
	]);

	return NextResponse.json({
		success: true,
		data: {sessions, total, page, limit},
	});
}
