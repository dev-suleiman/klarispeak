"use client";
import { useState, useEffect, useCallback } from "react";
import { Search, Plus, Zap, Clock, CheckCircle } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { SessionCard } from "@/components/sessions/SessionCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "all", label: "All Sessions", icon: null },
  { key: "live", label: "Live Now", icon: Zap },
  { key: "scheduled", label: "Upcoming", icon: Clock },
  { key: "completed", label: "Completed", icon: CheckCircle },
];

export default function SessionsPage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab !== "all") params.set("status", tab);
    if (search) params.set("q", search);
    try {
      const res = await fetch(`/api/sessions?${params}`);
      const data = await res.json();
      setSessions(data.data?.sessions ?? []);
      setTotal(data.data?.total ?? 0);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, [tab, search]);

  useEffect(() => {
    const t = setTimeout(fetchSessions, 300);
    return () => clearTimeout(t);
  }, [fetchSessions]);

  const liveSessions = sessions.filter(s => s.status === "LIVE");

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-extrabold">Browse Sessions</h1>
          <p className="text-muted-foreground mt-1">{total} session{total !== 1 ? "s" : ""} available</p>
        </div>
        {session?.user && (
          <Link href="/sessions/create">
            <Button><Plus className="w-4 h-4" />Host Session</Button>
          </Link>
        )}
      </div>

      {/* Live banner */}
      {liveSessions.length > 0 && tab === "all" && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-xl p-4 mb-6 flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
          <p className="text-sm font-semibold text-red-700 dark:text-red-400">
            {liveSessions.length} session{liveSessions.length > 1 ? "s" : ""} happening right now!
          </p>
          <button onClick={() => setTab("live")} className="ml-auto text-sm text-red-600 font-medium hover:underline">
            View all live →
          </button>
        </div>
      )}

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search sessions or presenters..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-muted p-1 rounded-lg w-fit">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
              tab === t.key ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.icon && <t.icon className="w-3.5 h-3.5" />}
            {t.label}
            {t.key === "live" && liveSessions.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            )}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No sessions found</h3>
          <p className="text-muted-foreground mb-6">Be the first to host a session!</p>
          {session?.user && (
            <Link href="/sessions/create"><Button>Host a Session</Button></Link>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map(s => <SessionCard key={s.id} session={s} />)}
        </div>
      )}
    </div>
  );
}
