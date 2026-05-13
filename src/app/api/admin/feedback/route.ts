import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);

	const [total, items] = await prisma.$transaction([
		prisma.feedback.count(),
		prisma.feedback.findMany({
			select: {
				id: true,
				confidenceRating: true,
				clarityRating: true,
				engagementRating: true,
				paceRating: true,
				qualityScore: true,
				isMarkedHelpful: true,
				createdAt: true,
				whatWorked: true,
				whatToImprove: true,
				audienceMember: {select: {id: true, email: true, name: true}},
				session: {
					select: {
						id: true,
						title: true,
						topic: true,
						status: true,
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
		data: {feedback: items, total, page, limit},
	});
}
