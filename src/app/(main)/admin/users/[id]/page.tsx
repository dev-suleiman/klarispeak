"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {useParams} from "next/navigation";
import {format} from "date-fns";
import {useToast} from "@/components/ui/toast";

const TIERS = ["FREE", "PRO", "COACH"] as const;
const ROLES = ["PRESENTER", "AUDIENCE", "ADMIN"] as const;

export default function AdminUserDetailPage() {
	const params = useParams();
	const id = params.id as string;
	const {addToast} = useToast();
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [data, setData] = useState<{
		user: Record<string, unknown>;
		recentPoints: unknown[];
		recentPayments: unknown[];
		recentAi: unknown[];
	} | null>(null);

	const [name, setName] = useState("");
	const [bio, setBio] = useState("");
	const [tier, setTier] = useState<string>("FREE");
	const [role, setRole] = useState<string>("PRESENTER");
	const [emailVerified, setEmailVerified] = useState(false);
	const [freeAi, setFreeAi] = useState(0);
	const [tz, setTz] = useState("UTC");
	const [setBalance, setSetBalance] = useState("");
	const [delta, setDelta] = useState("");
	const [deltaReason, setDeltaReason] = useState("");

	const load = useCallback(async () => {
		setLoading(true);
		const res = await fetch(`/api/admin/users/${id}`);
		const json = await res.json();
		if (!res.ok || !json.success) {
			setData(null);
			setLoading(false);
			return;
		}
		const u = json.data.user as Record<string, unknown>;
		setData(json.data);
		setName(String(u.name ?? ""));
		setBio(u.bio == null ? "" : String(u.bio));
		setTier(String(u.subscriptionTier ?? "FREE"));
		setRole(String(u.role ?? "PRESENTER"));
		setEmailVerified(Boolean(u.emailVerified));
		setFreeAi(Number(u.freeAISessionsRemaining ?? 0));
		setTz(String(u.userTimezone ?? "UTC"));
		setLoading(false);
	}, [id]);

	useEffect(() => {
		void load();
	}, [load]);

	async function saveProfile(e: React.FormEvent) {
		e.preventDefault();
		setSaving(true);
		const res = await fetch(`/api/admin/users/${id}`, {
			method: "PATCH",
			headers: {"Content-Type": "application/json"},
			body: JSON.stringify({
				name,
				bio: bio.trim() === "" ? null : bio,
				subscriptionTier: tier,
				role,
				emailVerified,
				freeAISessionsRemaining: freeAi,
				userTimezone: tz,
			}),
		});
		const json = await res.json();
		setSaving(false);
		if (!res.ok) {
			addToast({
				type: "error",
				message: json.error ?? "Save failed",
			});
			return;
		}
		addToast({type: "success", message: "User updated"});
		await load();
	}

	async function savePoints(e: React.FormEvent) {
		e.preventDefault();
		setSaving(true);
		const body: Record<string, unknown> = {};
		if (setBalance.trim() !== "") {
			body.setPointsBalanceTo = Number(setBalance);
		}
		if (delta.trim() !== "") {
			body.pointsAdjustDelta = Number(delta);
			body.pointsAdjustReason = deltaReason.trim() || "Admin adjustment";
		}
		const res = await fetch(`/api/admin/users/${id}`, {
			method: "PATCH",
			headers: {"Content-Type": "application/json"},
			body: JSON.stringify(body),
		});
		const json = await res.json();
		setSaving(false);
		if (!res.ok) {
			addToast({
				type: "error",
				message: json.error ?? "Points update failed",
			});
			return;
		}
		addToast({type: "success", message: "Points updated"});
		setSetBalance("");
		setDelta("");
		setDeltaReason("");
		await load();
	}

	if (loading) {
		return <p className="text-white/45">Loading user…</p>;
	}
	if (!data?.user) {
		return (
			<p className="text-white/45">
				User not found or access denied.{" "}
				<Link href="/admin/users" className="text-[#e5ff00] underline">
					Back to list
				</Link>
			</p>
		);
	}

	const u = data.user;

	return (
		<div className="space-y-8">
			<div>
				<Link
					href="/admin/users"
					className="text-sm text-white/45 hover:text-white"
				>
					← Users
				</Link>
				<h2 className="mt-2 font-display text-xl font-bold text-white">
					{String(u.name)}
				</h2>
				<p className="text-sm text-white/50">{String(u.email)}</p>
				<p className="mt-1 text-xs text-white/35 font-mono">{String(u.id)}</p>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<form
					onSubmit={saveProfile}
					className="space-y-4 rounded-xl p-5"
					style={{
						background: "rgba(255,255,255,0.03)",
						border: "1px solid rgba(255,255,255,0.08)",
					}}
				>
					<h3 className="text-sm font-semibold text-white">Profile & access</h3>
					<label className="block text-xs text-white/45">
						Name
						<input
							value={name}
							onChange={(e) => setName(e.target.value)}
							className="mt-1 w-full rounded-lg px-3 py-2 text-sm"
							style={{
								background: "rgba(0,0,0,0.25)",
								border: "1px solid rgba(255,255,255,0.1)",
								color: "#fafafa",
							}}
						/>
					</label>
					<label className="block text-xs text-white/45">
						Bio
						<textarea
							value={bio}
							onChange={(e) => setBio(e.target.value)}
							rows={3}
							className="mt-1 w-full rounded-lg px-3 py-2 text-sm"
							style={{
								background: "rgba(0,0,0,0.25)",
								border: "1px solid rgba(255,255,255,0.1)",
								color: "#fafafa",
							}}
						/>
					</label>
					<div className="grid gap-3 sm:grid-cols-2">
						<label className="block text-xs text-white/45">
							Subscription tier
							<select
								value={tier}
								onChange={(e) => setTier(e.target.value)}
								className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-black"
							>
								{TIERS.map((t) => (
									<option key={t} value={t}>
										{t}
									</option>
								))}
							</select>
						</label>
						<label className="block text-xs text-white/45">
							Role
							<select
								value={role}
								onChange={(e) => setRole(e.target.value)}
								className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-black"
							>
								{ROLES.map((r) => (
									<option key={r} value={r}>
										{r}
									</option>
								))}
							</select>
						</label>
					</div>
					<label className="flex items-center gap-2 text-sm text-white/70">
						<input
							type="checkbox"
							checked={emailVerified}
							onChange={(e) => setEmailVerified(e.target.checked)}
						/>
						Email verified
					</label>
					<label className="block text-xs text-white/45">
						Free AI sessions remaining
						<input
							type="number"
							min={0}
							value={freeAi}
							onChange={(e) => setFreeAi(Number(e.target.value))}
							className="mt-1 w-full rounded-lg px-3 py-2 text-sm tabular-nums"
							style={{
								background: "rgba(0,0,0,0.25)",
								border: "1px solid rgba(255,255,255,0.1)",
								color: "#fafafa",
							}}
						/>
					</label>
					<label className="block text-xs text-white/45">
						Timezone
						<input
							value={tz}
							onChange={(e) => setTz(e.target.value)}
							className="mt-1 w-full rounded-lg px-3 py-2 text-sm font-mono"
							style={{
								background: "rgba(0,0,0,0.25)",
								border: "1px solid rgba(255,255,255,0.1)",
								color: "#fafafa",
							}}
						/>
					</label>
					<button
						type="submit"
						disabled={saving}
						className="rounded-lg px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
						style={{background: "#e5ff00"}}
					>
						Save profile
					</button>
				</form>

				<form
					onSubmit={savePoints}
					className="space-y-4 rounded-xl p-5"
					style={{
						background: "rgba(255,255,255,0.03)",
						border: "1px solid rgba(255,255,255,0.08)",
					}}
				>
					<h3 className="text-sm font-semibold text-white">Points</h3>
					<p className="text-xs text-white/45">
						Current balance:{" "}
						<span className="font-mono text-white/80">
							{String(u.pointsBalance)}
						</span>
						. Adjustments create ledger rows (
						<code className="text-[#e5ff00]/80">ADMIN_*</code>).
					</p>
					<label className="block text-xs text-white/45">
						Set balance to (absolute)
						<input
							type="number"
							min={0}
							value={setBalance}
							onChange={(e) => setSetBalance(e.target.value)}
							placeholder="Leave empty to skip"
							className="mt-1 w-full rounded-lg px-3 py-2 text-sm tabular-nums"
							style={{
								background: "rgba(0,0,0,0.25)",
								border: "1px solid rgba(255,255,255,0.1)",
								color: "#fafafa",
							}}
						/>
					</label>
					<label className="block text-xs text-white/45">
						Or adjust by delta (+ / −)
						<input
							type="number"
							value={delta}
							onChange={(e) => setDelta(e.target.value)}
							placeholder="e.g. 50 or -25"
							className="mt-1 w-full rounded-lg px-3 py-2 text-sm tabular-nums"
							style={{
								background: "rgba(0,0,0,0.25)",
								border: "1px solid rgba(255,255,255,0.1)",
								color: "#fafafa",
							}}
						/>
					</label>
					<label className="block text-xs text-white/45">
						Reason (required with delta)
						<input
							value={deltaReason}
							onChange={(e) => setDeltaReason(e.target.value)}
							className="mt-1 w-full rounded-lg px-3 py-2 text-sm"
							style={{
								background: "rgba(0,0,0,0.25)",
								border: "1px solid rgba(255,255,255,0.1)",
								color: "#fafafa",
							}}
						/>
					</label>
					<button
						type="submit"
						disabled={saving}
						className="rounded-lg px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
						style={{background: "#e5ff00"}}
					>
						Apply points
					</button>
				</form>
			</div>

			<div
				className="rounded-xl p-5 text-xs text-white/50 space-y-1"
				style={{
					background: "rgba(255,255,255,0.02)",
					border: "1px solid rgba(255,255,255,0.06)",
				}}
			>
				<div>Google ID: {u.googleId ? String(u.googleId) : "—"}</div>
				<div>Paystack customer: {u.paystackCustomerId ? String(u.paystackCustomerId) : "—"}</div>
				<div>Stripe customer: {u.stripeCustomerId ? String(u.stripeCustomerId) : "—"}</div>
				<div>
					Created: {format(new Date(String(u.createdAt)), "PPpp")} · Updated:{" "}
					{format(new Date(String(u.updatedAt)), "PPpp")}
				</div>
			</div>

			<section>
				<h3 className="mb-2 text-sm font-semibold text-white">
					Recent AI sessions
				</h3>
				<ul className="space-y-2 text-sm">
					{(data.recentAi as {id: string; topic: string; status: string}[]).map(
						(s) => (
							<li key={s.id}>
								<Link
									href={`/admin/ai-sessions/${s.id}`}
									className="text-[#e5ff00] hover:underline"
								>
									{s.topic.slice(0, 80)}
									{s.topic.length > 80 ? "…" : ""}
								</Link>
								<span className="text-white/40"> · {s.status}</span>
							</li>
						),
					)}
				</ul>
			</section>

			<section>
				<h3 className="mb-2 text-sm font-semibold text-white">
					Recent point transactions
				</h3>
				<div className="overflow-x-auto rounded-lg border border-white/10">
					<table className="w-full min-w-[480px] text-left text-xs">
						<thead className="text-white/40">
							<tr>
								<th className="p-2">When</th>
								<th className="p-2">Amount</th>
								<th className="p-2">Type</th>
								<th className="p-2">Description</th>
							</tr>
						</thead>
						<tbody>
							{(
								data.recentPoints as {
									id: string;
									createdAt: string;
									amount: number;
									type: string;
									description: string;
								}[]
							).map((t) => (
								<tr key={t.id} className="border-t border-white/5">
									<td className="p-2 whitespace-nowrap text-white/45">
										{format(new Date(t.createdAt), "MMM d HH:mm")}
									</td>
									<td className="p-2 tabular-nums">{t.amount}</td>
									<td className="p-2">{t.type}</td>
									<td className="p-2 text-white/60">{t.description}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section>
				<h3 className="mb-2 text-sm font-semibold text-white">
					Recent payments
				</h3>
				<div className="overflow-x-auto rounded-lg border border-white/10">
					<table className="w-full min-w-[520px] text-left text-xs">
						<thead className="text-white/40">
							<tr>
								<th className="p-2">When</th>
								<th className="p-2">Amount</th>
								<th className="p-2">Type</th>
								<th className="p-2">Status</th>
								<th className="p-2">Ref</th>
							</tr>
						</thead>
						<tbody>
							{(
								data.recentPayments as {
									id: string;
									createdAt: string;
									amount: number;
									type: string;
									status: string;
									paystackReference: string;
								}[]
							).map((p) => (
								<tr key={p.id} className="border-t border-white/5">
									<td className="p-2 whitespace-nowrap text-white/45">
										{format(new Date(p.createdAt), "MMM d HH:mm")}
									</td>
									<td className="p-2 tabular-nums">{p.amount}</td>
									<td className="p-2">{p.type}</td>
									<td className="p-2">{p.status}</td>
									<td className="p-2 font-mono text-white/55">
										{p.paystackReference}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>
		</div>
	);
}
