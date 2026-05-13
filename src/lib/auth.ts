import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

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
                name: user.name ?? "Speaker",
                avatarUrl: user.image,
                googleId: account.providerAccountId,
                emailVerified: true,
                pointsBalance: 50,
              },
            });
            await prisma.pointTransaction.create({
              data: { userId: newUser.id, amount: 50, type: "WELCOME_BONUS", description: "Welcome to KlariSpeak! 🎉" },
            });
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
      if (user) {
        token.id = user.id;
        token.subscriptionTier = (user as any).subscriptionTier ?? "FREE";
        token.pointsBalance = (user as any).pointsBalance ?? 50;
      }
      if (trigger === "update" && token.id) {
        const dbUser = await prisma.user.findUnique({ where: { id: token.id as string } });
        if (dbUser) {
          token.pointsBalance = dbUser.pointsBalance;
          token.subscriptionTier = dbUser.subscriptionTier;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        (session.user as any).subscriptionTier = token.subscriptionTier;
        (session.user as any).pointsBalance = token.pointsBalance;
      }
      return session;
    },
  },

});

