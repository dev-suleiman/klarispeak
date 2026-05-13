import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);

	const [total, purchases] = await prisma.$transaction([
		prisma.aISessionPurchase.count(),
		prisma.aISessionPurchase.findMany({
			select: {
				id: true,
				quantity: true,
				price: true,
				bundleType: true,
				status: true,
				sessionsUsed: true,
				purchasedAt: true,
				expiresAt: true,
				user: {select: {id: true, email: true, name: true}},
			},
			orderBy: {purchasedAt: "desc"},
			skip,
			take: limit,
		}),
	]);

	return NextResponse.json({
		success: true,
		data: {purchases, total, page, limit},
	});
}
