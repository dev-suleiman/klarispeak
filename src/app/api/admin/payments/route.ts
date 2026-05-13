import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);

	const [total, records] = await prisma.$transaction([
		prisma.paymentRecord.count(),
		prisma.paymentRecord.findMany({
			select: {
				id: true,
				paystackReference: true,
				amount: true,
				type: true,
				status: true,
				metadata: true,
				createdAt: true,
				user: {select: {id: true, email: true, name: true}},
			},
			orderBy: {createdAt: "desc"},
			skip,
			take: limit,
		}),
	]);

	return NextResponse.json({
		success: true,
		data: {records, total, page, limit},
	});
}
