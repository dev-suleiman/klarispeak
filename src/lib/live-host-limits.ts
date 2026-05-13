import type { SubscriptionTier } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  FREE_LIVE_HOST_ROLLING_WINDOW_DAYS,
  FREE_LIVE_HOST_SESSIONS_CAP,
  FREE_LIVE_MAX_DURATION_MINUTES,
  PRO_LIVE_HOST_SESSIONS_CAP,
} from "@/lib/subscription-config";

function liveHostRollingWindowStart(): Date {
  const d = new Date();
  d.setDate(d.getDate() - FREE_LIVE_HOST_ROLLING_WINDOW_DAYS);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Hosted live sessions created since the rolling window start (includes cancelled — prevents create/cancel spam). */
export async function countHostedLiveSessionsInWindow(presenterId: string): Promise<number> {
  return prisma.presentationSession.count({
    where: {
      presenterId,
      createdAt: { gte: liveHostRollingWindowStart() },
    },
  });
}

export type LiveHostingSummary = {
  sessionsUsed: number;
  sessionsCap: number | null;
  maxDurationMinutes: number;
  canHost: boolean;
  rollingWindowDays: number;
};

export async function getLiveHostingSummary(
  userId: string,
  tier: SubscriptionTier,
): Promise<LiveHostingSummary> {
  const sessionsUsed = await countHostedLiveSessionsInWindow(userId);
  if (tier === "FREE") {
    return {
      sessionsUsed,
      sessionsCap: FREE_LIVE_HOST_SESSIONS_CAP,
      maxDurationMinutes: FREE_LIVE_MAX_DURATION_MINUTES,
      canHost: sessionsUsed < FREE_LIVE_HOST_SESSIONS_CAP,
      rollingWindowDays: FREE_LIVE_HOST_ROLLING_WINDOW_DAYS,
    };
  }
  if (tier === "PRO") {
    return {
      sessionsUsed,
      sessionsCap: PRO_LIVE_HOST_SESSIONS_CAP,
      maxDurationMinutes: 15,
      canHost: sessionsUsed < PRO_LIVE_HOST_SESSIONS_CAP,
      rollingWindowDays: FREE_LIVE_HOST_ROLLING_WINDOW_DAYS,
    };
  }
  // COACH (and any future paid tier you treat as unlimited live creates)
  return {
    sessionsUsed,
    sessionsCap: null,
    maxDurationMinutes: 15,
    canHost: true,
    rollingWindowDays: FREE_LIVE_HOST_ROLLING_WINDOW_DAYS,
  };
}

/** Daily room lifetime in seconds: tighter for Free to reduce idle room cost. */
export function dailyRoomTtlSeconds(tier: SubscriptionTier, durationMinutes: number): number {
  const bufferMin = tier === "FREE" ? 20 : 40;
  const cap = tier === "FREE" ? 3600 : 7200;
  return Math.min(cap, (durationMinutes + bufferMin) * 60);
}
