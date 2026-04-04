"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function JoinButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleJoin() {
    setLoading(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to join");
      router.push(`/sessions/${sessionId}/room`);
    } catch (err: any) {
      addToast({ type: "error", message: err.message });
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleJoin} loading={loading} size="lg">
      <Video className="w-4 h-4" />Join Session
    </Button>
  );
}
