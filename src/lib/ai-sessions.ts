import { prisma } from "@/lib/db";
import {
  PRO_AI_MONTHLY_SOFT_CAP,
  PRO_AI_ROLLING_WINDOW_DAYS,
} from "@/lib/subscription-config";

// AI Session Pricing - paid bundles only
export const AI_SESSION_PRICING = {
    SINGLE: { quantity: 1, price: 0.50, bundle: "SINGLE" },
    BUNDLE_5: { quantity: 5, price: 2.0, bundle: "BUNDLE_5" },
    BUNDLE_10: { quantity: 10, price: 3.5, bundle: "BUNDLE_10" },
    BUNDLE_25: { quantity: 25, price: 8.0, bundle: "BUNDLE_25" },
} as const;

function rollingAiSessionWindowStart(): Date {
    const d = new Date();
    d.setDate(d.getDate() - PRO_AI_ROLLING_WINDOW_DAYS);
    d.setHours(0, 0, 0, 0);
    return d;
}

/** Completed AI practice sessions in the fair-use rolling window (Pro cap). */
export async function countProWindowAiSessions(userId: string): Promise<number> {
    return prisma.aISession.count({
        where: {
            userId,
            createdAt: { gte: rollingAiSessionWindowStart() },
        },
    });
}

async function hasActivePurchasedAiSessions(userId: string): Promise<boolean> {
    const activePurchase = await prisma.aISessionPurchase.findFirst({
        where: {
            userId,
            status: "ACTIVE",
            expiresAt: { gt: new Date() },
            sessionsUsed: {
                lt: prisma.aISessionPurchase.fields.quantity,
            },
        },
    });
    return !!activePurchase;
}

export async function checkAISessionAvailable(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            freeAISessionsRemaining: true,
            subscriptionTier: true,
        },
    });

    if (!user) throw new Error("User not found");

    // Coach: unlimited AI sessions (no soft cap)
    if (user.subscriptionTier === "COACH") return true;

    // Pro: generous monthly fair use, then shop packs or upgrade
    if (user.subscriptionTier === "PRO") {
        const used = await countProWindowAiSessions(userId);
        if (used < PRO_AI_MONTHLY_SOFT_CAP) return true;
        return hasActivePurchasedAiSessions(userId);
    }

    // Free tier: has free sessions remaining or purchased sessions
    if (user.freeAISessionsRemaining > 0) return true;

    return hasActivePurchasedAiSessions(userId);
}

async function consumeFromPurchasedPack(
    userId: string,
): Promise<{ source: "PURCHASED"; remaining: number }> {
    const activePurchase = await prisma.aISessionPurchase.findFirst({
        where: {
            userId,
            status: "ACTIVE",
            expiresAt: { gt: new Date() },
            sessionsUsed: {
                lt: prisma.aISessionPurchase.fields.quantity,
            },
        },
    });

    if (!activePurchase) throw new Error("No AI sessions available");

    const updated = await prisma.aISessionPurchase.update({
        where: { id: activePurchase.id },
        data: { sessionsUsed: { increment: 1 } },
        select: { sessionsUsed: true, quantity: true },
    });

    return {
        source: "PURCHASED",
        remaining: updated.quantity - updated.sessionsUsed,
    };
}

export async function consumeAISession(userId: string): Promise<{ source: "FREE" | "PRO" | "PURCHASED"; remaining: number }> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            freeAISessionsRemaining: true,
            subscriptionTier: true,
            lastAISessionReset: true,
        },
    });

    if (!user) throw new Error("User not found");

    // Check if monthly reset needed (30 days)
    const daysSinceReset = Math.floor(
        (new Date().getTime() - user.lastAISessionReset.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSinceReset >= 30) {
        await resetMonthlyFreeAISessions(userId);
        return consumeAISession(userId); // Recurse with fresh sessions
    }

    // Coach: unlimited pool (no numeric remaining)
    if (user.subscriptionTier === "COACH") {
        return { source: "PRO", remaining: -1 };
    }

    // Pro: fair use (session row already created before this runs)
    if (user.subscriptionTier === "PRO") {
        const used = await countProWindowAiSessions(userId);
        if (used <= PRO_AI_MONTHLY_SOFT_CAP) {
            return {
                source: "PRO",
                remaining: Math.max(0, PRO_AI_MONTHLY_SOFT_CAP - used),
            };
        }
        return consumeFromPurchasedPack(userId);
    }

    // Free tier: consume from free pool
    if (user.freeAISessionsRemaining > 0) {
        const updated = await prisma.user.update({
            where: { id: userId },
            data: { freeAISessionsRemaining: { decrement: 1 } },
            select: { freeAISessionsRemaining: true },
        });
        return { source: "FREE", remaining: updated.freeAISessionsRemaining };
    }

    return consumeFromPurchasedPack(userId);
}

export async function purchaseAISessions(
    userId: string,
    bundleType: keyof typeof AI_SESSION_PRICING,
    stripeChargeId?: string
): Promise<{ id: string; quantity: number; expiresAt: Date }> {
    const pricing = AI_SESSION_PRICING[bundleType];

    const purchase = await prisma.aISessionPurchase.create({
        data: {
            userId,
            quantity: pricing.quantity,
            price: pricing.price,
            bundleType: pricing.bundle,
            expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
            status: "ACTIVE",
        },
        select: { id: true, quantity: true, expiresAt: true },
    });

    return purchase;
}

export async function resetMonthlyFreeAISessions(userId: string): Promise<void> {
    await prisma.user.update({
        where: { id: userId },
        data: {
            freeAISessionsRemaining: 5,
            lastAISessionReset: new Date(),
        },
    });
}

export async function getSessionsRemaining(userId: string): Promise<{
    free: number;
    purchased: number;
    isUnlimited: boolean;
    proIncludedRemaining?: number;
    proIncludedCap?: number;
}> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            freeAISessionsRemaining: true,
            subscriptionTier: true,
        },
    });

    if (!user) throw new Error("User not found");

    if (user.subscriptionTier === "COACH") {
        const purchases = await prisma.aISessionPurchase.aggregate({
            where: {
                userId,
                status: "ACTIVE",
                expiresAt: { gt: new Date() },
            },
            _sum: {
                quantity: true,
                sessionsUsed: true,
            },
        });
        const purchasedRemaining =
            (purchases._sum.quantity || 0) - (purchases._sum.sessionsUsed || 0);
        return {
            free: 0,
            purchased: purchasedRemaining,
            isUnlimited: true,
            proIncludedRemaining: undefined,
            proIncludedCap: undefined,
        };
    }

    const purchases = await prisma.aISessionPurchase.aggregate({
        where: {
            userId,
            status: "ACTIVE",
            expiresAt: { gt: new Date() },
        },
        _sum: {
            quantity: true,
            sessionsUsed: true,
        },
    });

    const purchasedRemaining =
        (purchases._sum.quantity || 0) - (purchases._sum.sessionsUsed || 0);

    if (user.subscriptionTier === "PRO") {
        const used = await countProWindowAiSessions(userId);
        return {
            free: 0,
            purchased: purchasedRemaining,
            isUnlimited: false,
            proIncludedRemaining: Math.max(0, PRO_AI_MONTHLY_SOFT_CAP - used),
            proIncludedCap: PRO_AI_MONTHLY_SOFT_CAP,
        };
    }

    return {
        free: user.freeAISessionsRemaining,
        purchased: purchasedRemaining,
        isUnlimited: false,
    };
}
