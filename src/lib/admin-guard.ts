import {NextResponse} from "next/server";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {UserRole} from "@prisma/client";

export type AdminGate =
	| {ok: true; adminId: string}
	| {ok: false; response: NextResponse};

/**
 * Server-only: use in /api/admin/* routes. Never trust client role alone.
 */
export async function requireAdminGate(): Promise<AdminGate> {
	const session = await auth();
	if (!session?.user?.id) {
		return {
			ok: false,
			response: NextResponse.json({error: "Unauthorized"}, {status: 401}),
		};
	}
	const user = await prisma.user.findUnique({
		where: {id: session.user.id},
		select: {role: true},
	});
	if (user?.role !== UserRole.ADMIN) {
		return {
			ok: false,
			response: NextResponse.json({error: "Forbidden"}, {status: 403}),
		};
	}
	return {ok: true, adminId: session.user.id};
}

export function parsePagination(
	searchParams: URLSearchParams,
	defaultLimit = 25,
) {
	const page = Math.max(1, Number(searchParams.get("page")) || 1);
	const limit = Math.min(
		100,
		Math.max(1, Number(searchParams.get("limit")) || defaultLimit),
	);
	return {page, limit, skip: (page - 1) * limit};
}
