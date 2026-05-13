import type {DefaultSession} from "next-auth";
import type {SubscriptionTier, UserRole} from "@prisma/client";

declare module "next-auth" {
	interface User {
		role?: UserRole;
		subscriptionTier?: SubscriptionTier;
		pointsBalance?: number;
	}

	interface Session {
		user: {
			id: string;
			role: UserRole;
			subscriptionTier: SubscriptionTier;
			pointsBalance: number;
		} & DefaultSession["user"];
	}
}

declare module "next-auth/jwt" {
	interface JWT {
		id?: string;
		role?: UserRole;
		subscriptionTier?: SubscriptionTier;
		pointsBalance?: number;
	}
}
