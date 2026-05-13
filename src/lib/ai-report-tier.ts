import type {SubscriptionTier} from "@prisma/client";

export type StoredReportTier = "COMPACT" | "FULL";

/** Free accounts get compact AI debriefs; Pro and Coach get full coaching + audio-aware path. */
export function reportTierForSubscription(
	tier: SubscriptionTier,
): StoredReportTier {
	return tier === "FREE" ? "COMPACT" : "FULL";
}
