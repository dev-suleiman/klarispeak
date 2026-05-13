import { prisma } from "@/lib/db";

// AI Session Pricing - paid bundles only
export const AI_SESSION_PRICING = {
    SINGLE: { quantity: 1, price: 0.50, bundle: "SINGLE" },
    BUNDLE_5: { quantity: 5, price: 2.0, bundle: "BUNDLE_5" },
    BUNDLE_10: { quantity: 10, price: 3.5, bundle: "BUNDLE_10" },
    BUNDLE_25: { quantity: 25, price: 8.0, bundle: "BUNDLE_25" },
} as const;

export async function checkAISessionAvailable(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            freeAISessionsRemaining: true,
            subscriptionTier: true,
        },
    });

    if (!user) throw new Error("User not found");

    // Pro tier: unlimited AI sessions
    if (user.subscriptionTier === "PRO") return true;

    // Free tier: has free sessions remaining or purchased sessions
    if (user.freeAISessionsRemaining > 0) return true;

    // Check for active purchased sessions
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

    // Pro tier: unlimited
    if (user.subscriptionTier === "PRO") {
        return { source: "PRO", remaining: -1 }; // -1 indicates unlimited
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

    // Consume from purchased sessions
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
}> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            freeAISessionsRemaining: true,
            subscriptionTier: true,
        },
    });

    if (!user) throw new Error("User not found");

    if (user.subscriptionTier === "PRO") {
        return { free: 0, purchased: 0, isUnlimited: true };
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

    return {
        free: user.freeAISessionsRemaining,
        purchased: purchasedRemaining,
        isUnlimited: false,
    };
}
