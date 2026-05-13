"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Coins, Info } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { calculatePointsCost } from "@/lib/utils";
import type { LiveHostingSummary } from "@/lib/live-host-limits";
import {
  FREE_LIVE_HOST_ROLLING_WINDOW_DAYS,
  FREE_LIVE_HOST_SESSIONS_CAP,
  FREE_LIVE_MAX_DURATION_MINUTES,
  PRO_LIVE_HOST_SESSIONS_CAP,
} from "@/lib/subscription-config";

const TOPICS = ["Business & Finance", "Technology", "Leadership & Management", "Entrepreneurship", "Education", "Health & Wellness", "Arts & Culture", "Science", "Personal Development", "Other"];
const DURATIONS = [{ value: 10, label: "10 minutes" }, { value: 15, label: "15 minutes" }];
const AUDIENCE_SIZES = [2, 3, 4, 5, 6, 7, 8];

export default function CreateSessionPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [hosting, setHosting] = useState<LiveHostingSummary | null>(null);
  const [form, setForm] = useState({
    title: "",
    topic: "Business & Finance",
    description: "",
    durationMinutes: 10,
    maxAudienceSize: 5,
    scheduledAt: new Date(Date.now() + 30 * 60 * 1000).toISOString().slice(0, 16),
    isPrivate: false,
  });

  const tier = session?.user?.subscriptionTier ?? "FREE";
  const isFreeTier = tier === "FREE";

  const durationOptions = isFreeTier
    ? DURATIONS.filter((d) => d.value <= FREE_LIVE_MAX_DURATION_MINUTES)
    : DURATIONS;

  useEffect(() => {
    if (!session?.user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/users/me");
        const json = await res.json();
        if (!cancelled && json.success && json.data?.liveHosting) {
          setHosting(json.data.liveHosting as LiveHostingSummary);
        }
      } catch {
        /* keep null; API still enforces */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (isFreeTier && form.durationMinutes > FREE_LIVE_MAX_DURATION_MINUTES) {
      setForm((f) => ({ ...f, durationMinutes: FREE_LIVE_MAX_DURATION_MINUTES }));
    }
  }, [isFreeTier, form.durationMinutes]);

  const pointsCost = calculatePointsCost(form.durationMinutes, form.maxAudienceSize);
  const balance = session?.user?.pointsBalance ?? 0;
  const canAfford = !isFreeTier || balance >= pointsCost;
  const hostQuotaBlocks =
    hosting != null && hosting.sessionsCap != null && !hosting.canHost;
  const canSubmit = canAfford && !hostQuotaBlocks;

  function update(key: string, value: string | number | boolean) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.user) { router.push("/login"); return; }
    if (!canAfford) {
      addToast({ type: "error", message: `Need ${pointsCost} points. You have ${balance}.` });
      return;
    }
    if (hostQuotaBlocks) {
      addToast({
        type: "error",
        message: isFreeTier
          ? `Free plan allows ${FREE_LIVE_HOST_SESSIONS_CAP} hosted live sessions per ${FREE_LIVE_HOST_ROLLING_WINDOW_DAYS} days. Upgrade to Pro for a higher allowance.`
          : `Pro plan allows ${PRO_LIVE_HOST_SESSIONS_CAP} new hosted sessions per ${FREE_LIVE_HOST_ROLLING_WINDOW_DAYS} days. Older sessions roll out of the window over time.`,
      });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, scheduledAt: new Date(form.scheduledAt).toISOString() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create session");
      addToast({
        type: "success",
        message: isFreeTier ? `Session created! −${pointsCost} pts` : "Session created!",
      });
      router.push(`/sessions/${data.data.id}`);
    } catch (err: unknown) {
      addToast({ type: "error", message: err instanceof Error ? err.message : "Failed" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 pb-24 sm:px-6 md:pb-8">
      <Link href="/sessions" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-sm">
        <ArrowLeft className="w-4 h-4" /> Back to sessions
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-extrabold mb-2">Host a Session</h1>
        <p className="text-muted-foreground">Create a live presentation practice session and get real audience feedback.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="p-6 space-y-5">
          <h2 className="font-bold text-lg">Session Details</h2>
          <div>
            <label className="text-sm font-medium block mb-1.5">Session Title *</label>
            <Input placeholder="e.g. How I Built a Startup in 30 Days" value={form.title} onChange={e => update("title", e.target.value)} required maxLength={120} />
            <p className="text-xs text-muted-foreground mt-1">{form.title.length}/120 characters</p>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Topic *</label>
            <select
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              value={form.topic}
              onChange={e => update("topic", e.target.value)}
            >
              {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Description</label>
            <Textarea placeholder="What will you cover? What's your presentation about?" value={form.description} onChange={e => update("description", e.target.value)} rows={3} maxLength={500} />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Scheduled Time *</label>
            <Input type="datetime-local" value={form.scheduledAt} onChange={e => update("scheduledAt", e.target.value)} required min={new Date().toISOString().slice(0, 16)} />
          </div>
        </Card>

        <Card className="p-6 space-y-5">
          <h2 className="font-bold text-lg">Session Settings</h2>
          <div>
            <label className="text-sm font-medium block mb-2">Duration</label>
            {isFreeTier && (
              <p className="text-xs text-muted-foreground mb-2">
                Free plan: up to {FREE_LIVE_MAX_DURATION_MINUTES} minutes per session. Pro unlocks 15-minute slots.
              </p>
            )}
            <div className={durationOptions.length === 1 ? "grid grid-cols-1 gap-2" : "grid grid-cols-2 gap-2"}>
              {durationOptions.map(d => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => update("durationMinutes", d.value)}
                  className={`p-3 rounded-lg border text-sm font-medium transition-all ${form.durationMinutes === d.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-muted-foreground"}`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium block mb-2">Max Audience Size</label>
            <div className="grid grid-cols-4 gap-2">
              {AUDIENCE_SIZES.map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => update("maxAudienceSize", n)}
                  className={`p-2.5 rounded-lg border text-sm font-medium transition-all ${form.maxAudienceSize === n ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-muted-foreground"}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="private"
              checked={form.isPrivate}
              onChange={e => update("isPrivate", e.target.checked)}
              className="w-4 h-4 rounded accent-primary"
            />
            <label htmlFor="private" className="text-sm font-medium cursor-pointer">
              Private session (invite-only link)
            </label>
          </div>
        </Card>

        {hosting != null && hosting.sessionsCap != null && (
          <Card
            className={
              hosting.canHost
                ? "border-border bg-muted/30 p-5"
                : "border-destructive/25 bg-destructive/5 p-5"
            }
          >
            <div className="flex items-start gap-3">
              <Info className={`mt-0.5 size-5 shrink-0 ${hosting.canHost ? "text-primary" : "text-destructive"}`} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-foreground">
                  {isFreeTier ? "Free live hosting quota" : "Pro live hosting quota"}
                </p>
                <p className="mt-1 text-muted-foreground">
                  You&apos;ve created{" "}
                  <span className="font-medium text-foreground">
                    {hosting.sessionsUsed} / {hosting.sessionsCap}
                  </span>{" "}
                  hosted live sessions in the last {hosting.rollingWindowDays} days (video infrastructure).{" "}
                  {isFreeTier
                    ? "Shorter slots and a rolling cap keep the Free tier sustainable."
                    : "This cap limits worst-case video cost while staying generous for normal hosts."}
                </p>
                {!hosting.canHost && isFreeTier && (
                  <p className="mt-2">
                    <Link href="/pricing" className="font-semibold text-primary underline-offset-4 hover:underline">
                      Upgrade to Pro
                    </Link>{" "}
                    for more hosted sessions per month and 15-minute slots.
                  </p>
                )}
                {!hosting.canHost && !isFreeTier && (
                  <p className="mt-2 text-muted-foreground">
                    Wait until older hosted sessions fall outside the rolling window, or contact support if you need a higher volume (e.g. clubs and programs).
                  </p>
                )}
              </div>
            </div>
          </Card>
        )}

        <Card className={`p-5 ${canSubmit ? "border-primary/20 bg-primary/5" : "border-destructive/20 bg-destructive/5"}`}>
          <div className="flex items-start gap-3">
            <Coins className={`w-5 h-5 mt-0.5 ${canSubmit ? "text-primary" : "text-destructive"}`} />
            <div className="flex-1">
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold">{isFreeTier ? "Session cost" : "Reference point cost"}</span>
                <span className={`text-2xl font-extrabold ${canSubmit ? "text-primary" : "text-destructive"}`}>{pointsCost} pts</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {isFreeTier
                  ? "Free hosts pay this once when the session is created."
                  : "Pro hosts are not charged points when creating a session. This value is used for audience rewards."}
              </p>
              <p className="text-sm text-muted-foreground mt-1">Your balance: {balance} pts</p>
              {!canAfford && (
                <p className="text-sm text-destructive font-medium mt-1">
                  You need {pointsCost - balance} more points. Attend sessions to earn them, or visit the shop.
                </p>
              )}
              {hostQuotaBlocks && (
                <p className="text-sm text-destructive font-medium mt-1">
                  Hosting limit reached for this rolling window. See quota above.
                </p>
              )}
              {canSubmit && isFreeTier && (
                <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Info className="w-3.5 h-3.5" />
                  You&apos;ll have {balance - pointsCost} pts after creating this session.
                </div>
              )}
              {canSubmit && !isFreeTier && (
                <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Info className="w-3.5 h-3.5" />
                  Earn points by joining others&apos; sessions as audience.
                </div>
              )}
            </div>
          </div>
        </Card>

        <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!canSubmit}>
          Create Session
        </Button>
      </form>
    </div>
  );
}
