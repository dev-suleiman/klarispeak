import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);
	const userId = searchParams.get("userId");

	const where = userId ? {userId} : {};

	const [total, transactions] = await prisma.$transaction([
		prisma.pointTransaction.count({where}),
		prisma.pointTransaction.findMany({
			where,
			select: {
				id: true,
				userId: true,
				amount: true,
				type: true,
				description: true,
				sessionId: true,
				createdAt: true,
				user: {select: {email: true, name: true}},
			},
			orderBy: {createdAt: "desc"},
			skip,
			take: limit,
		}),
	]);

	return NextResponse.json({
		success: true,
		data: {transactions, total, page, limit},
	});
}
