import { prisma } from "@/lib/db";

// Points system for LIVE SESSIONS ONLY
// AI session purchases are handled separately in ai-sessions.ts
export const POINTS = {
  WELCOME_BONUS: 5,
  SESSION_CREATION_BASIC: 2,
  SESSION_CREATION_PREMIUM: 5,
  SESSION_FULL_ATTENDANCE: 20,
  SESSION_PARTIAL_ATTENDANCE: 10,
  FEEDBACK_SUBMITTED: 2,
  HIGH_QUALITY_FEEDBACK_BONUS: 5,
  HELPFUL_FEEDBACK_BONUS: 3,
  WEEKLY_STREAK_BONUS: 25,
  REFERRAL_BONUS: 30,
  PROFILE_COMPLETE: 10,
} as const;

export async function awardPoints(
  userId: string,
  amount: number,
  type: string,
  description: string,
  sessionId?: string
) {
  const [transaction, user] = await prisma.$transaction([
    prisma.pointTransaction.create({
      data: { userId, amount, type, description, sessionId },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { pointsBalance: { increment: amount } },
    }),
  ]);

  return { transaction, newBalance: user.pointsBalance };
}

export async function deductPoints(
  userId: string,
  amount: number,
  type: string,
  description: string,
  sessionId?: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.pointsBalance < amount) {
    throw new Error("Insufficient points balance");
  }

  const [transaction, updatedUser] = await prisma.$transaction([
    prisma.pointTransaction.create({
      data: { userId, amount: -amount, type, description, sessionId },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { pointsBalance: { decrement: amount } },
    }),
  ]);

  return { transaction, newBalance: updatedUser.pointsBalance };
}

export async function getPointsHistory(userId: string, limit = 20) {
  return prisma.pointTransaction.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function checkWeeklyStreak(userId: string): Promise<boolean> {
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Monday
  weekStart.setHours(0, 0, 0, 0);

  const sessionsThisWeek = await prisma.sessionParticipant.count({
    where: {
      userId,
      joinedAt: { gte: weekStart },
      attendancePct: { gte: 40 },
    },
  });

  return sessionsThisWeek >= 3;
}
