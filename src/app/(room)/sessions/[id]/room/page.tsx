"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Users, Clock, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/components/ui/toast";

export default function SessionRoomPage({ params }: { params: { id: string } }) {
  const { data: authSession } = useSession();
  const router = useRouter();
  const { addToast } = useToast();
  const [sessionData, setSessionData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch(`/api/sessions/${params.id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Session not found");
        setSessionData(data.data);
        if (data.data.status === "SCHEDULED" && authSession?.user?.id === data.data.presenterId) {
          const startRes = await fetch(`/api/sessions/${params.id}/start`, { method: "POST" });
          if (startRes.ok) {
            const refetch = await fetch(`/api/sessions/${params.id}`);
            const refetchJson = await refetch.json();
            if (refetch.ok) setSessionData(refetchJson.data);
          }
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (authSession !== undefined) fetchSession();
  }, [params.id, authSession]);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLeave = useCallback(async () => {
    const uid = authSession?.user?.id;
    const isPresenter = Boolean(uid && sessionData?.presenterId && uid === sessionData.presenterId);
    const status = sessionData?.status as string | undefined;

    if (isPresenter && (status === "LIVE" || status === "SCHEDULED")) {
      try {
        const res = await fetch(`/api/sessions/${params.id}/end`, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          addToast({
            type: "error",
            message: typeof data.error === "string" ? data.error : "Could not end session",
          });
          return;
        }
      } catch {
        addToast({ type: "error", message: "Could not end session. Check your connection." });
        return;
      }
    }

    router.push(`/sessions/${params.id}?ended=1`);
  }, [authSession?.user?.id, sessionData?.presenterId, sessionData?.status, params.id, router, addToast]);

  const formatTime = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-red-500 border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Setting up your room...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-white font-semibold mb-2">Couldn&apos;t load session</p>
          <p className="text-gray-400 text-sm mb-4">{error}</p>
          <button onClick={() => router.back()} className="text-red-400 hover:text-red-300 text-sm underline">Go back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Top bar */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/sessions/${params.id}`} className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <p className="font-semibold text-white text-sm truncate max-w-xs">{sessionData?.title}</p>
            <p className="text-xs text-gray-400">{sessionData?.topic}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-gray-300 text-sm">
            <Clock className="w-4 h-4" /> {formatTime(elapsed)}
          </div>
          <div className="flex items-center gap-1.5 text-gray-300 text-sm">
            <Users className="w-4 h-4" /> {sessionData?._count?.participants ?? 0}
          </div>
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <button
            onClick={handleLeave}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors"
          >
            Leave
          </button>
        </div>
      </div>

      {/* Video */}
      <div className="flex-1">
        {sessionData?.dailyRoomUrl ? (
          <iframe
            src={sessionData.dailyRoomUrl}
            allow="camera;microphone;fullscreen;speaker;display-capture"
            className="w-full h-full min-h-[calc(100vh-56px)]"
            style={{ border: "none" }}
          />
        ) : (
          <div className="flex items-center justify-center min-h-[calc(100vh-56px)]">
            <div className="text-center text-gray-400 max-w-sm">
              <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-10 h-10 text-gray-600" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Video not configured</h3>
              <p className="text-sm mb-4">Add DAILY_API_KEY to your .env.local to enable video calls.</p>
              <code className="text-xs bg-gray-800 rounded-lg px-3 py-2 block text-gray-300">
                DAILY_API_KEY=your_key_here
              </code>
              <a href="https://dashboard.daily.co" target="_blank" rel="noreferrer"
                className="mt-4 inline-block text-red-400 hover:text-red-300 text-sm underline">
                Get a free Daily.co API key →
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
