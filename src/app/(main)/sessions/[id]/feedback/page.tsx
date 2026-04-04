import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";

export default async function FeedbackPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const presentationSession = await prisma.presentationSession.findUnique({
    where: { id: params.id },
    include: { presenter: { select: { name: true } } },
  });
  if (!presentationSession) notFound();
  if (presentationSession.status !== "COMPLETED") redirect(`/sessions/${params.id}`);

  const existingFeedback = await prisma.feedback.findUnique({
    where: { sessionId_audienceMemberId: { sessionId: params.id, audienceMemberId: session.user.id } },
  });
  if (existingFeedback) redirect(`/sessions/${params.id}`);

  const participation = await prisma.sessionParticipant.findUnique({
    where: { sessionId_userId: { sessionId: params.id, userId: session.user.id } },
  });
  if (!participation || participation.attendancePct < 40) redirect(`/sessions/${params.id}`);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 max-w-xl py-8">
      <Link href={`/sessions/${params.id}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-sm">
        <ArrowLeft className="w-4 h-4" /> Back to session
      </Link>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold mb-1">{presentationSession.title}</h1>
        <p className="text-muted-foreground">by {presentationSession.presenter.name}</p>
      </div>
      <Card className="p-6">
        <FeedbackForm sessionId={params.id} />
      </Card>
    </div>
  );
}
