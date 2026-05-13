import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create 5 users
  const passwordHash = await bcrypt.hash("password123", 10);

  const alice = await prisma.user.upsert({
    where: { email: "alice@klarispeak.app" },
    update: {},
    create: {
      email: "alice@klarispeak.app",
      passwordHash,
      name: "Alice Johnson",
      bio: "Product Manager | Aspiring Public Speaker",
      emailVerified: true,
      pointsBalance: 120,
      subscriptionTier: "PRO",
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@klarispeak.app" },
    update: {},
    create: {
      email: "bob@klarispeak.app",
      passwordHash,
      name: "Bob Chen",
      bio: "Software Engineer | TEDx Attendee",
      emailVerified: true,
      pointsBalance: 85,
    },
  });

  const carol = await prisma.user.upsert({
    where: { email: "carol@klarispeak.app" },
    update: {},
    create: {
      email: "carol@klarispeak.app",
      passwordHash,
      name: "Carol Mensah",
      bio: "Entrepreneur | Pitch Competition Winner",
      emailVerified: true,
      pointsBalance: 200,
      subscriptionTier: "PRO",
    },
  });

  const david = await prisma.user.upsert({
    where: { email: "david@klarispeak.app" },
    update: {},
    create: {
      email: "david@klarispeak.app",
      passwordHash,
      name: "David Osei",
      bio: "PhD Candidate | Conference Speaker",
      emailVerified: true,
      pointsBalance: 60,
    },
  });

  await prisma.user.upsert({
    where: { email: "emma@klarispeak.app" },
    update: {},
    create: {
      email: "emma@klarispeak.app",
      passwordHash,
      name: "Emma Williams",
      bio: "Marketing Lead | Story-driven communicator",
      emailVerified: true,
      pointsBalance: 45,
    },
  });

  await prisma.user.upsert({
    where: { email: "admin@klarispeak.app" },
    update: { role: "ADMIN" },
    create: {
      email: "admin@klarispeak.app",
      passwordHash,
      name: "Site Admin",
      emailVerified: true,
      role: "ADMIN",
      pointsBalance: 500,
      subscriptionTier: "PRO",
    },
  });

  // Create 3 sessions
  const now = new Date();
  const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Session 1 - LIVE now
  const liveSession = await prisma.presentationSession.upsert({
    where: { id: "live-session-001" },
    update: {},
    create: {
      id: "live-session-001",
      presenterId: alice.id,
      title: "How I Built a Startup in 30 Days",
      topic: "Entrepreneurship",
      description:
        "Join me as I walk through my experience of building a tech startup from idea to launch in under a month. I'll cover lessons learned, mistakes made, and what I would do differently.",
      durationMinutes: 15,
      maxAudienceSize: 8,
      status: "LIVE",
      scheduledAt: new Date(now.getTime() - 5 * 60 * 1000),
      startedAt: new Date(now.getTime() - 5 * 60 * 1000),
      dailyRoomName: "speakup-live-demo",
      dailyRoomUrl: "https://speakup.daily.co/speakup-live-demo",
      pointsCost: 50,
    },
  });

  // Session 2 - UPCOMING
  const upcomingSession = await prisma.presentationSession.upsert({
    where: { id: "upcoming-session-001" },
    update: {},
    create: {
      id: "upcoming-session-001",
      presenterId: bob.id,
      title: "Effective Communication in Remote Teams",
      topic: "Leadership & Management",
      description:
        "Practical strategies for staying connected and communicating clearly when your team is distributed across time zones.",
      durationMinutes: 10,
      maxAudienceSize: 5,
      status: "SCHEDULED",
      scheduledAt: inTwoHours,
      pointsCost: 30,
    },
  });

  // Session 3 - COMPLETED
  const completedSession = await prisma.presentationSession.upsert({
    where: { id: "completed-session-001" },
    update: {},
    create: {
      id: "completed-session-001",
      presenterId: carol.id,
      title: "The Art of the Investor Pitch",
      topic: "Business & Finance",
      description:
        "What separates a funded pitch from a forgotten one? I break down the key elements that make investors say yes.",
      durationMinutes: 15,
      maxAudienceSize: 8,
      status: "COMPLETED",
      scheduledAt: yesterday,
      startedAt: yesterday,
      endedAt: new Date(yesterday.getTime() + 15 * 60 * 1000),
      pointsCost: 80,
    },
  });

  // Add participants to live session
  await prisma.sessionParticipant.upsert({
    where: { sessionId_userId: { sessionId: liveSession.id, userId: bob.id } },
    update: {},
    create: {
      sessionId: liveSession.id,
      userId: bob.id,
      joinedAt: new Date(now.getTime() - 4 * 60 * 1000),
      attendancePct: 30,
    },
  });

  await prisma.sessionParticipant.upsert({
    where: { sessionId_userId: { sessionId: liveSession.id, userId: david.id } },
    update: {},
    create: {
      sessionId: liveSession.id,
      userId: david.id,
      joinedAt: new Date(now.getTime() - 3 * 60 * 1000),
      attendancePct: 25,
    },
  });

  // Add participants to completed session
  await prisma.sessionParticipant.upsert({
    where: { sessionId_userId: { sessionId: completedSession.id, userId: alice.id } },
    update: {},
    create: {
      sessionId: completedSession.id,
      userId: alice.id,
      attendancePct: 100,
      pointsEarned: 20,
      hasSubmittedFeedback: true,
    },
  });

  await prisma.sessionParticipant.upsert({
    where: { sessionId_userId: { sessionId: completedSession.id, userId: david.id } },
    update: {},
    create: {
      sessionId: completedSession.id,
      userId: david.id,
      attendancePct: 90,
      pointsEarned: 20,
      hasSubmittedFeedback: true,
    },
  });

  // Add feedback for completed session
  await prisma.feedback.upsert({
    where: { sessionId_audienceMemberId: { sessionId: completedSession.id, audienceMemberId: alice.id } },
    update: {},
    create: {
      sessionId: completedSession.id,
      audienceMemberId: alice.id,
      confidenceRating: 5,
      clarityRating: 4,
      engagementRating: 5,
      paceRating: 4,
      whatWorked: "The structure was incredibly clear. The way Carol broke down each element with real examples made it very actionable.",
      whatToImprove: "Would love to see more data on what specific phrases resonate with investors.",
      qualityScore: 0.92,
    },
  });

  await prisma.feedback.upsert({
    where: { sessionId_audienceMemberId: { sessionId: completedSession.id, audienceMemberId: david.id } },
    update: {},
    create: {
      sessionId: completedSession.id,
      audienceMemberId: david.id,
      confidenceRating: 4,
      clarityRating: 5,
      engagementRating: 4,
      paceRating: 3,
      whatWorked: "Excellent storytelling. The opening hook was perfect.",
      whatToImprove: "The pace felt a bit fast in the middle section.",
      qualityScore: 0.85,
    },
  });

  // Add point transactions
  await prisma.pointTransaction.createMany({
    data: [
      { userId: alice.id, amount: 50, type: "WELCOME_BONUS", description: "Welcome to KlariSpeak!" },
      { userId: alice.id, amount: 20, type: "SESSION_ATTENDANCE", description: "Attended: The Art of the Investor Pitch", sessionId: completedSession.id },
      { userId: alice.id, amount: 15, type: "FEEDBACK_SUBMITTED", description: "Feedback submitted for: The Art of the Investor Pitch", sessionId: completedSession.id },
      { userId: alice.id, amount: -80, type: "SESSION_CREATED", description: "Created session: How I Built a Startup in 30 Days", sessionId: liveSession.id },
      { userId: bob.id, amount: 50, type: "WELCOME_BONUS", description: "Welcome to KlariSpeak!" },
      { userId: bob.id, amount: -30, type: "SESSION_CREATED", description: "Created session: Effective Communication in Remote Teams", sessionId: upcomingSession.id },
      { userId: carol.id, amount: 50, type: "WELCOME_BONUS", description: "Welcome to KlariSpeak!" },
      { userId: carol.id, amount: 20, type: "SESSION_ATTENDANCE", description: "Attended: How I Built a Startup in 30 Days", sessionId: liveSession.id },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Seed complete!");
  console.log("\n📧 Test accounts (password: password123):");
  console.log("  alice@klarispeak.app (Pro tier, 120 pts)")
  console.log("  bob@klarispeak.app (Free tier, 85 pts)")
  console.log("  carol@klarispeak.app (Pro tier, 200 pts)")
  console.log("  david@klarispeak.app (Free tier, 60 pts)")
  console.log("  emma@klarispeak.app (Free tier, 45 pts)");
  console.log("  admin@klarispeak.app (ADMIN role — staff dashboard)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
