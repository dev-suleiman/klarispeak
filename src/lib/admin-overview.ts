import {prisma} from "@/lib/db";

export async function getAdminOverviewData() {
	const weekAgo = new Date();
	weekAgo.setDate(weekAgo.getDate() - 7);
	const dayAgo = new Date();
	dayAgo.setDate(dayAgo.getDate() - 1);

	const [
		usersTotal,
		usersLast7d,
		usersLast24h,
		presentationsTotal,
		presScheduled,
		presLive,
		presCompleted,
		presCancelled,
		aiSessionsTotal,
		aiSessionsLast7d,
		feedbackTotal,
		participantsTotal,
		paymentsAgg,
		paymentsLast30d,
		purchasesActive,
		coachLinks,
	] = await prisma.$transaction([
		prisma.user.count(),
		prisma.user.count({where: {createdAt: {gte: weekAgo}}}),
		prisma.user.count({where: {createdAt: {gte: dayAgo}}}),
		prisma.presentationSession.count(),
		prisma.presentationSession.count({where: {status: "SCHEDULED"}}),
		prisma.presentationSession.count({where: {status: "LIVE"}}),
		prisma.presentationSession.count({where: {status: "COMPLETED"}}),
		prisma.presentationSession.count({where: {status: "CANCELLED"}}),
		prisma.aISession.count(),
		prisma.aISession.count({where: {createdAt: {gte: weekAgo}}}),
		prisma.feedback.count(),
		prisma.sessionParticipant.count(),
		prisma.paymentRecord.aggregate({
			where: {status: "completed"},
			_sum: {amount: true},
			_count: {_all: true},
		}),
		prisma.paymentRecord.count({
			where: {
				createdAt: {gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)},
			},
		}),
		prisma.aISessionPurchase.count({
			where: {status: "ACTIVE", expiresAt: {gt: new Date()}},
		}),
		prisma.coachStudent.count(),
	]);

	const byStatus: Record<string, number> = {
		SCHEDULED: presScheduled,
		LIVE: presLive,
		COMPLETED: presCompleted,
		CANCELLED: presCancelled,
	};

	return {
		users: {
			total: usersTotal,
			last7d: usersLast7d,
			last24h: usersLast24h,
		},
		presentationSessions: {
			total: presentationsTotal,
			byStatus,
		},
		aiSessions: {
			total: aiSessionsTotal,
			last7d: aiSessionsLast7d,
		},
		feedback: {total: feedbackTotal},
		participants: {total: participantsTotal},
		payments: {
			completedCount: paymentsAgg._count._all,
			completedSum: paymentsAgg._sum.amount ?? 0,
			last30dCount: paymentsLast30d,
		},
		aiPurchases: {activeBundles: purchasesActive},
		coachStudents: {links: coachLinks},
	};
}

export type AdminOverviewData = Awaited<
	ReturnType<typeof getAdminOverviewData>
>;
