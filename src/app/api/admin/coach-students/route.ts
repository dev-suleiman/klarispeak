import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);

	const [total, links] = await prisma.$transaction([
		prisma.coachStudent.count(),
		prisma.coachStudent.findMany({
			select: {
				id: true,
				createdAt: true,
				coach: {select: {id: true, email: true, name: true}},
				student: {select: {id: true, email: true, name: true}},
			},
			orderBy: {createdAt: "desc"},
			skip,
			take: limit,
		}),
	]);

	return NextResponse.json({
		success: true,
		data: {links, total, page, limit},
	});
}
