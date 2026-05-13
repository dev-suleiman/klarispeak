import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import type {SubscriptionTier, UserRole} from "@prisma/client";
import { prisma } from "@/lib/db";
import { awardPoints } from "@/lib/points";
import { displayNameFromEmail } from "@/lib/display-name";
import { WELCOME_POINTS } from "@/lib/points-economy";

// Log configuration status (only in production for debugging)
if (process.env.NODE_ENV === "production") {
  console.log("Auth Configuration:");
  console.log("- NEXTAUTH_SECRET:", process.env.NEXTAUTH_SECRET ? "✓ Set" : "✗ Missing");
  console.log("- NEXTAUTH_URL:", process.env.NEXTAUTH_URL || "Using default");
  console.log("- Database:", process.env.DATABASE_URL ? "✓ Connected" : "✗ Missing");
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            console.error("Missing email or password");
            return null;
          }
          const user = await prisma.user.findUnique({
            where: { email: credentials.email as string },
          });
          if (!user || !user.passwordHash) {
            console.error("User not found or no password hash");
            return null;
          }
          const isValid = await bcrypt.compare(credentials.password as string, user.passwordHash);
          if (!isValid) {
            console.error("Invalid password");
            return null;
          }
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.avatarUrl,
            subscriptionTier: user.subscriptionTier,
            pointsBalance: user.pointsBalance,
            role: user.role,
          };
        } catch (error) {
          console.error("Auth error:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      try {
        if (account?.provider === "google") {
          const existing = await prisma.user.findUnique({ where: { email: user.email! } });
          if (!existing) {
            const newUser = await prisma.user.create({
              data: {
                email: user.email!,
                name: user.name?.trim() || displayNameFromEmail(user.email!),
                avatarUrl: user.image,
                googleId: account.providerAccountId,
                emailVerified: true,
                pointsBalance: 0,
              },
            });
            await awardPoints(newUser.id, WELCOME_POINTS, "WELCOME_BONUS", "Welcome to KlariSpeak!");
            user.id = newUser.id;
          } else {
            user.id = existing.id;
          }
        }
        return true;
      } catch (error) {
        console.error("SignIn callback error:", error);
        return false;
      }
    },
    async jwt({ token, user, trigger }) {
      if (user?.id) {
        token.id = user.id;
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { role: true, subscriptionTier: true, pointsBalance: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.subscriptionTier = dbUser.subscriptionTier;
          token.pointsBalance = dbUser.pointsBalance;
        }
      }
      if (trigger === "update" && token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true, subscriptionTier: true, pointsBalance: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.subscriptionTier = dbUser.subscriptionTier;
          token.pointsBalance = dbUser.pointsBalance;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as UserRole) ?? "PRESENTER";
        session.user.subscriptionTier =
          (token.subscriptionTier as SubscriptionTier) ?? "FREE";
        session.user.pointsBalance =
          typeof token.pointsBalance === "number" ? token.pointsBalance : 0;
      }
      return session;
    },
  },

});

