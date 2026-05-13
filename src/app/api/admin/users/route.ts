import {NextRequest, NextResponse} from "next/server";
import {parsePagination, requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";
import {Prisma} from "@prisma/client";

const userSelect = {
	id: true,
	email: true,
	name: true,
	role: true,
	subscriptionTier: true,
	pointsBalance: true,
	freeAISessionsRemaining: true,
	emailVerified: true,
	createdAt: true,
	googleId: true,
	_count: {
		select: {
			hostedSessions: true,
			participations: true,
			aiSessions: true,
			paymentRecords: true,
		},
	},
} satisfies Prisma.UserSelect;

export async function GET(req: NextRequest) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const {searchParams} = new URL(req.url);
	const {page, limit, skip} = parsePagination(searchParams);
	const q = (searchParams.get("q") ?? "").trim();

	const where: Prisma.UserWhereInput =
		q.length > 0
			? {
					OR: [
						{email: {contains: q, mode: "insensitive"}},
						{name: {contains: q, mode: "insensitive"}},
						{id: {equals: q}},
					],
				}
			: {};

	const [total, users] = await prisma.$transaction([
		prisma.user.count({where}),
		prisma.user.findMany({
			where,
			select: userSelect,
			orderBy: {createdAt: "desc"},
			skip,
			take: limit,
		}),
	]);

	return NextResponse.json({
		success: true,
		data: {users, total, page, limit},
	});
}
