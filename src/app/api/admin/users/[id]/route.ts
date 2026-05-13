import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";
import {SubscriptionTier, UserRole} from "@prisma/client";
import {awardPoints} from "@/lib/points";

const patchSchema = z
	.object({
		name: z.string().min(2).max(80).optional(),
		bio: z.string().max(500).nullable().optional(),
		subscriptionTier: z.nativeEnum(SubscriptionTier).optional(),
		role: z.nativeEnum(UserRole).optional(),
		emailVerified: z.boolean().optional(),
		freeAISessionsRemaining: z.number().int().min(0).max(9999).optional(),
		userTimezone: z.string().min(1).max(80).optional(),
		setPointsBalanceTo: z.number().int().min(0).optional(),
		pointsAdjustDelta: z.number().int().optional(),
		pointsAdjustReason: z.string().min(3).max(240).optional(),
	})
	.superRefine((data, ctx) => {
		if (data.pointsAdjustDelta != null && !data.pointsAdjustReason) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "pointsAdjustReason is required when pointsAdjustDelta is set",
				path: ["pointsAdjustReason"],
			});
		}
		if (
			data.setPointsBalanceTo != null &&
			data.pointsAdjustDelta != null
		) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "Use only one of setPointsBalanceTo or pointsAdjustDelta",
				path: ["setPointsBalanceTo"],
			});
		}
	});

export async function GET(
	_req: NextRequest,
	{params}: {params: {id: string}},
) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const user = await prisma.user.findUnique({
		where: {id: params.id},
		select: {
			id: true,
			email: true,
			name: true,
			bio: true,
			avatarUrl: true,
			role: true,
			subscriptionTier: true,
			pointsBalance: true,
			freeAISessionsRemaining: true,
			lastAISessionReset: true,
			userTimezone: true,
			emailVerified: true,
			googleId: true,
			paystackCustomerId: true,
			stripeCustomerId: true,
			createdAt: true,
			updatedAt: true,
			_count: {
				select: {
					hostedSessions: true,
					participations: true,
					aiSessions: true,
					paymentRecords: true,
					pointTransactions: true,
					feedbackGiven: true,
					aiSessionPurchases: true,
				},
			},
		},
	});

	if (!user) {
		return NextResponse.json({error: "User not found"}, {status: 404});
	}

	const recentPoints = await prisma.pointTransaction.findMany({
		where: {userId: params.id},
		orderBy: {createdAt: "desc"},
		take: 40,
	});

	const recentPayments = await prisma.paymentRecord.findMany({
		where: {userId: params.id},
		orderBy: {createdAt: "desc"},
		take: 20,
	});

	const recentAi = await prisma.aISession.findMany({
		where: {userId: params.id},
		orderBy: {createdAt: "desc"},
		take: 15,
		select: {
			id: true,
			topic: true,
			durationSecs: true,
			status: true,
			createdAt: true,
			report: {select: {overallScore: true}},
		},
	});

	return NextResponse.json({
		success: true,
		data: {user, recentPoints, recentPayments, recentAi},
	});
}

export async function PATCH(
	req: NextRequest,
	{params}: {params: {id: string}},
) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	let body: unknown;
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({error: "Invalid JSON"}, {status: 400});
	}

	const parsed = patchSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{error: "Validation failed", details: parsed.error.flatten()},
			{status: 400},
		);
	}

	const data = parsed.data;
	const id = params.id;

	try {
		if (data.setPointsBalanceTo != null) {
			const current = await prisma.user.findUnique({
				where: {id},
				select: {pointsBalance: true},
			});
			if (!current) {
				return NextResponse.json({error: "User not found"}, {status: 404});
			}
			const delta = data.setPointsBalanceTo - current.pointsBalance;
			if (delta !== 0) {
				await awardPoints(
					id,
					delta,
					"ADMIN_SET_BALANCE",
					`Admin set balance to ${data.setPointsBalanceTo}`,
				);
			}
		} else if (
			data.pointsAdjustDelta != null &&
			data.pointsAdjustReason
		) {
			await awardPoints(
				id,
				data.pointsAdjustDelta,
				"ADMIN_ADJUSTMENT",
				data.pointsAdjustReason,
			);
		}

		const {
			setPointsBalanceTo: _s,
			pointsAdjustDelta: _d,
			pointsAdjustReason: _r,
			...rest
		} = data;
		const hasProfile = Object.keys(rest).length > 0;

		const updated = hasProfile
			? await prisma.user.update({
					where: {id},
					data: rest,
					select: {
						id: true,
						email: true,
						name: true,
						bio: true,
						role: true,
						subscriptionTier: true,
						pointsBalance: true,
						freeAISessionsRemaining: true,
						emailVerified: true,
						userTimezone: true,
						updatedAt: true,
					},
				})
			: await prisma.user.findUniqueOrThrow({
					where: {id},
					select: {
						id: true,
						email: true,
						name: true,
						bio: true,
						role: true,
						subscriptionTier: true,
						pointsBalance: true,
						freeAISessionsRemaining: true,
						emailVerified: true,
						userTimezone: true,
						updatedAt: true,
					},
				});

		return NextResponse.json({success: true, data: updated});
	} catch (e) {
		console.error(e);
		return NextResponse.json(
			{error: "Update failed", message: String(e)},
			{status: 400},
		);
	}
}
