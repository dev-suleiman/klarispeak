"use client";

import {useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import {format} from "date-fns";
import {ArrowLeft, Loader2} from "lucide-react";

type Side = {
	id: string;
	topic: string;
	createdAt: string;
	reportTier: string;
	overallScore: number;
	coachNote: string;
	improvements: unknown;
};

export default function ComparePracticePage() {
	const {data: session, status} = useSession();
	const router = useRouter();
	const [sessions, setSessions] = useState<
		{id: string; topic: string; createdAt: string}[]
	>([]);
	const [idA, setIdA] = useState("");
	const [idB, setIdB] = useState("");
	const [result, setResult] = useState<{a: Side; b: Side} | null>(null);
	const [loading, setLoading] = useState(false);
	const [err, setErr] = useState<string | null>(null);

	const tier = session?.user?.subscriptionTier ?? "FREE";
	const isPro = tier === "PRO" || tier === "COACH";

	useEffect(() => {
		if (status === "unauthenticated") router.push("/login?callbackUrl=/ai-practice/compare");
	}, [status, router]);

	useEffect(() => {
		if (!session?.user?.id || !isPro) return;
		fetch("/api/ai-sessions")
			.then((r) => r.json())
			.then((d) => {
				if (d.success && Array.isArray(d.data)) {
					setSessions(
						d.data.map((s: {id: string; topic: string; createdAt: string}) => ({
							id: s.id,
							topic: s.topic,
							createdAt: s.createdAt,
						})),
					);
				}
			});
	}, [session?.user?.id, isPro]);

	const opts = useMemo(
		() =>
			sessions.map((s) => (
				<option key={s.id} value={s.id}>
					{s.topic.slice(0, 55)}
					{s.topic.length > 55 ? "…" : ""} — {format(new Date(s.createdAt), "MMM d")}
				</option>
			)),
		[sessions],
	);

	async function runCompare() {
		setErr(null);
		setResult(null);
		if (!idA || !idB || idA === idB) {
			setErr("Pick two different sessions.");
			return;
		}
		setLoading(true);
		try {
			const res = await fetch(
				`/api/ai-sessions/compare?idA=${encodeURIComponent(idA)}&idB=${encodeURIComponent(idB)}`,
			);
			const json = await res.json();
			if (!res.ok) throw new Error(json.error ?? "Compare failed");
			setResult(json.data);
		} catch (e) {
			setErr(e instanceof Error ? e.message : "Compare failed");
		} finally {
			setLoading(false);
		}
	}

	if (status === "loading") {
		return (
			<div className="flex min-h-[40vh] items-center justify-center text-white/50">
				<Loader2 className="size-8 animate-spin" />
			</div>
		);
	}

	if (!isPro) {
		return (
			<div className="mx-auto max-w-lg px-5 py-16 text-center">
				<h1 className="font-display text-2xl font-bold text-white mb-3">
					Compare takes — Pro
				</h1>
				<p className="text-sm text-white/50 mb-6">
					Side-by-side debriefs for two practice sessions are included
					with Pro so you can see how your delivery moved between reps.
				</p>
				<Link
					href="/pricing"
					className="inline-flex rounded-xl bg-[#e5ff00] px-5 py-2.5 text-sm font-semibold text-black"
				>
					View Pro
				</Link>
			</div>
		);
	}

	function impList(x: unknown): string[] {
		return Array.isArray(x) ? x.map(String) : [];
	}

	return (
		<div className="mx-auto max-w-5xl px-5 py-10 pb-28 text-[#fafafa]">
			<Link
				href="/ai-practice"
				className="mb-8 inline-flex items-center gap-2 text-sm text-white/45 hover:text-white"
			>
				<ArrowLeft className="size-4" /> Compare practice
			</Link>

			<h1 className="font-display text-3xl font-bold text-white mb-2">
				Compare two sessions
			</h1>
			<p className="text-sm text-white/45 mb-8 max-w-xl">
				Choose two completed runs. We load both debriefs so you can compare
				notes and scores in one view.
			</p>

			<div
				className="mb-8 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:flex-wrap sm:items-end"
				style={{
					border: "1px solid rgba(255,255,255,0.08)",
					background: "rgba(255,255,255,0.02)",
				}}
			>
				<label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs text-white/45">
					Session A
					<select
						value={idA}
						onChange={(e) => setIdA(e.target.value)}
						className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
					>
						<option value="">Select…</option>
						{opts}
					</select>
				</label>
				<label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs text-white/45">
					Session B
					<select
						value={idB}
						onChange={(e) => setIdB(e.target.value)}
						className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
					>
						<option value="">Select…</option>
						{opts}
					</select>
				</label>
				<button
					type="button"
					disabled={loading}
					onClick={() => void runCompare()}
					className="rounded-xl bg-[#e5ff00] px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-50"
				>
					{loading ? "Loading…" : "Compare"}
				</button>
			</div>

			{err ? (
				<p className="text-sm text-red-400/90 mb-6">{err}</p>
			) : null}

			{result ? (
				<div className="grid gap-6 md:grid-cols-2">
					{[result.a, result.b].map((side) => (
						<div
							key={side.id}
							className="rounded-2xl p-5"
							style={{
								border: "1px solid rgba(255,255,255,0.08)",
								background: "rgba(255,255,255,0.02)",
							}}
						>
							<p className="text-xs text-white/35 mb-1">
								{format(new Date(side.createdAt), "PPp")} ·{" "}
								{side.reportTier}
							</p>
							<h2 className="font-display text-lg font-semibold text-white mb-2 line-clamp-3">
								{side.topic}
							</h2>
							<p className="text-2xl font-bold text-[#e5ff00] mb-4">
								{side.overallScore.toFixed(0)}
								<span className="text-sm font-normal text-white/40">
									{" "}
									/ 100
								</span>
							</p>
							<p className="text-sm leading-relaxed text-white/65 whitespace-pre-line mb-4">
								{side.coachNote}
							</p>
							<ul className="list-decimal space-y-2 pl-4 text-sm text-white/55">
								{impList(side.improvements).map((t, i) => (
									<li key={`${side.id}-${i}`}>{t}</li>
								))}
							</ul>
							<Link
								href={`/ai-practice/${side.id}/report`}
								className="mt-4 inline-block text-xs font-semibold text-[#e5ff00] hover:underline"
							>
								Open full report →
							</Link>
						</div>
					))}
				</div>
			) : null}
		</div>
	);
}
