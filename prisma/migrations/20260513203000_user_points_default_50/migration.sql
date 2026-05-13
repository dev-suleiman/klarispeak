-- New signups / raw inserts align with WELCOME_POINTS grant (see points-economy.ts).
ALTER TABLE "User" ALTER COLUMN "pointsBalance" SET DEFAULT 50;
