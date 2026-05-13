"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {useParams} from "next/navigation";
import {format} from "date-fns";

export default function AdminAiSessionDetailPage() {
	const params = useParams();
	const id = params.id as string;
	const [loading, setLoading] = useState(true);
	const [payload, setPayload] = useState<Record<string, unknown> | null>(null);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			const res = await fetch(`/api/admin/ai-sessions/${id}`);
			const json = await res.json();
			if (!cancelled) {
				setPayload(res.ok && json.success ? json.data : null);
				setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [id]);

	if (loading) return <p className="text-white/45">Loading…</p>;
	if (!payload) {
		return (
			<p className="text-white/45">
				Not found.{" "}
				<Link href="/admin/ai-sessions" className="text-[#e5ff00] underline">
					Back
				</Link>
			</p>
		);
	}

	const u = payload.user as {email: string; name: string};
	const report = payload.report as Record<string, unknown> | null;

	return (
		<div className="space-y-6">
			<Link href="/admin/ai-sessions" className="text-sm text-white/45 hover:text-white">
				← AI sessions
			</Link>
			<div>
				<h2 className="font-display text-lg font-bold text-white line-clamp-3">
					{String(payload.topic)}
				</h2>
				<p className="mt-1 text-sm text-white/50">
					{u.name} · {u.email}
				</p>
				<p className="text-xs text-white/35 mt-1">
					{String(payload.status)} · {String(payload.durationSecs)}s ·{" "}
					{format(new Date(String(payload.createdAt)), "PPpp")}
				</p>
			</div>

			{report ? (
				<div
					className="rounded-xl p-4 text-sm space-y-2"
					style={{
						border: "1px solid rgba(255,255,255,0.08)",
						background: "rgba(255,255,255,0.02)",
					}}
				>
					<h3 className="font-semibold text-white">Report snapshot</h3>
					<pre className="overflow-x-auto text-xs text-white/60 max-h-64 overflow-y-auto whitespace-pre-wrap">
						{JSON.stringify(report, null, 2)}
					</pre>
				</div>
			) : (
				<p className="text-sm text-white/45">No report attached.</p>
			)}

			<div
				className="rounded-xl p-4"
				style={{
					border: "1px solid rgba(255,255,255,0.08)",
					background: "rgba(255,255,255,0.02)",
				}}
			>
				<h3 className="mb-2 font-semibold text-white text-sm">Transcript preview</h3>
				{payload.transcriptRaw ? (
					<pre className="text-xs text-white/65 whitespace-pre-wrap max-h-[480px] overflow-y-auto font-sans">
						{String(payload.transcriptRaw)}
					</pre>
				) : (
					<p className="text-xs text-white/45">No transcript stored.</p>
				)}
				{payload.transcriptWasTruncated ? (
					<p className="mt-2 text-xs text-amber-400/90">
						Preview truncated server-side for performance.
					</p>
				) : null}
			</div>
		</div>
	);
}
