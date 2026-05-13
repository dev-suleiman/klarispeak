"use client";
import {useState, useEffect} from "react";
import {useSession} from "next-auth/react";
import {signOut} from "next-auth/react";
import {redirect} from "next/navigation";
import {Save, LogOut, User, Clock} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Card} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {useToast} from "@/components/ui/toast";
import {COMMON_TIMEZONES, getTimezoneName} from "@/lib/timezone";

export default function SettingsPage() {
	const {data: session, update} = useSession();
	const {addToast} = useToast();
	const [name, setName] = useState("");
	const [bio, setBio] = useState("");
	const [timezone, setTimezone] = useState("UTC");
	const [loading, setLoading] = useState(false);
	const [userData, setUserData] = useState<any>(null);

	useEffect(() => {
		if (session?.user) {
			fetch("/api/users/me")
				.then((r) => r.json())
				.then((d) => {
					setUserData(d.data);
					setName(d.data.name ?? "");
					setBio(d.data.bio ?? "");
					setTimezone(d.data.userTimezone ?? "UTC");
				});
		}
	}, [session?.user]);

	if (!session?.user) {
		return (
			<div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center">
				<p className="text-muted-foreground">
					Please sign in to view settings.
				</p>
			</div>
		);
	}

	async function handleSave(e: React.FormEvent) {
		e.preventDefault();
		setLoading(true);
		try {
			const res = await fetch("/api/users/me", {
				method: "PATCH",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify({name, bio, userTimezone: timezone}),
			});
			if (!res.ok) throw new Error("Failed to save");
			await update();
			addToast({
				type: "success",
				message: "Profile updated successfully!",
			});
		} catch {
			addToast({type: "error", message: "Failed to save changes"});
		} finally {
			setLoading(false);
		}
	}

	const tier = userData?.subscriptionTier ?? "FREE";

	return (
		<div className="w-full max-w-5xl mx-auto px-4 sm:px-6 max-w-xl py-8 space-y-6 pb-24 md:pb-8">
			<div>
				<h1 className="text-3xl font-extrabold mb-1">Settings</h1>
				<p className="text-muted-foreground">
					Manage your profile and account preferences
				</p>
			</div>

			{/* Plan */}
			<Card className="p-5 flex items-center justify-between">
				<div>
					<p className="text-sm text-muted-foreground">
						Current Plan
					</p>
					<div className="flex items-center gap-2 mt-1">
						<Badge
							className={
								tier === "FREE"
									? "bg-muted text-muted-foreground border-0"
									: "gradient-primary text-white border-0"
							}
						>
							{tier}
						</Badge>
						<span className="text-sm font-medium">
							{tier === "FREE"
								? "Free tier"
								: tier === "PRO"
									? "$9/month"
									: "$29/month"}
						</span>
					</div>
				</div>
				{tier === "FREE" && (
					<a href="/pricing">
						<Button size="sm" variant="outline">
							Upgrade
						</Button>
					</a>
				)}
			</Card>

			{/* Profile form */}
			<Card className="p-6">
				<h2 className="font-bold text-lg mb-5 flex items-center gap-2">
					<User className="w-4 h-4" />
					Profile
				</h2>
				<form onSubmit={handleSave} className="space-y-4">
					<div>
						<label className="text-sm font-medium block mb-1.5">
							Display Name
						</label>
						<Input
							value={name}
							onChange={(e) => setName(e.target.value)}
							placeholder="Your name"
							required
						/>
					</div>
					<div>
						<label className="text-sm font-medium block mb-1.5">
							Email
						</label>
						<Input
							value={session.user.email ?? ""}
							disabled
							className="opacity-60"
						/>
						<p className="text-xs text-muted-foreground mt-1">
							Email cannot be changed
						</p>
					</div>
					<div>
						<label className="text-sm font-medium block mb-1.5">
							Bio
						</label>
						<Textarea
							value={bio}
							onChange={(e) => setBio(e.target.value)}
							placeholder="Tell other speakers a bit about yourself…"
							rows={3}
							maxLength={300}
						/>
						<p className="text-xs text-muted-foreground mt-1">
							{bio.length}/300
						</p>
					</div>
					<Button type="submit" loading={loading} className="w-full">
						<Save className="w-4 h-4" />
						Save Changes
					</Button>
				</form>
			</Card>

			{/* Timezone settings */}
			<Card className="p-6">
				<h2 className="font-bold text-lg mb-5 flex items-center gap-2">
					<Clock className="w-4 h-4" />
					Session Scheduling
				</h2>
				<div className="space-y-4">
					<div>
						<label className="text-sm font-medium block mb-1.5">
							Your Timezone
						</label>
						<select
							value={timezone}
							onChange={(e) => {
								setTimezone(e.target.value);
								handleSave({preventDefault: () => {}} as any);
							}}
							className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
						>
							{COMMON_TIMEZONES.map((tz) => (
								<option key={tz} value={tz}>
									{getTimezoneName(tz)} ({tz})
								</option>
							))}
						</select>
						<p className="text-xs text-muted-foreground mt-2">
							This helps presenters see what time your sessions
							start in their timezone.
						</p>
					</div>
				</div>
			</Card>

			{/* Points summary */}
			{userData && (
				<Card className="p-5">
					<p className="text-sm text-muted-foreground mb-1">
						Points Balance
					</p>
					<p className="text-3xl font-extrabold text-gradient">
						{userData.pointsBalance}
					</p>
					<p className="text-sm text-muted-foreground mt-1">
						{userData._count.hostedSessions} sessions hosted ·{" "}
						{userData._count.participations} attended ·{" "}
						{userData._count.feedbackGiven} feedbacks given
					</p>
				</Card>
			)}

			{/* Sign out */}
			<Card className="p-5">
				<h2 className="font-bold mb-3">Account</h2>
				<Button
					variant="outline"
					className="w-full border-destructive/30 text-destructive hover:bg-destructive/5"
					onClick={() => signOut({callbackUrl: "/"})}
				>
					<LogOut className="w-4 h-4" />
					Sign Out
				</Button>
			</Card>
		</div>
	);
}
