import Link from "next/link";
import {
	Brain,
	Mic2,
	Play,
	ArrowRight,
	Star,
	Zap,
	BarChart3,
	Users,
	Clock,
	CheckCircle,
	ChevronRight,
} from "lucide-react";
import {auth} from "@/lib/auth";
import {LandingValueSections} from "@/components/marketing/LandingValueSections";
import {KlariSpeakMark} from "@/components/brand/KlariSpeakMark";
import {PRO_AI_MONTHLY_SOFT_CAP, PRO_LIVE_HOST_SESSIONS_CAP} from "@/lib/subscription-config";

export default async function LandingPage() {
	const session = await auth();

	return (
		<div
			className="flex flex-col w-full overflow-x-hidden"
			style={{background: "#09090b"}}
		>
			{/* ── HERO ─────────────────────────────────── */}
			<section className="relative min-h-[100svh] flex items-center justify-center overflow-hidden px-5">
				{/* Grid background */}
				<div
					className="absolute inset-0 pointer-events-none"
					style={{
						backgroundImage:
							"linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
						backgroundSize: "60px 60px",
					}}
				/>
				{/* Glow blobs */}
				<div
					className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full pointer-events-none"
					style={{
						background:
							"radial-gradient(circle, rgba(229,255,0,0.07) 0%, transparent 70%)",
					}}
				/>
				<div
					className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full pointer-events-none"
					style={{
						background:
							"radial-gradient(circle, rgba(255,107,53,0.06) 0%, transparent 70%)",
					}}
				/>

				<div className="relative z-10 w-full max-w-5xl mx-auto text-center">
					{/* Label */}
					<div
						className="inline-flex items-center gap-2 mb-8 px-4 py-2 rounded-full glass-bright animate-float-up"
						style={{border: "1px solid rgba(229,255,0,0.2)"}}
					>
						<span
							className="w-1.5 h-1.5 rounded-full animate-recording"
							style={{background: "#e5ff00"}}
						/>
						<span
							className="text-xs font-semibold tracking-widest uppercase"
							style={{color: "rgba(255,255,255,0.7)"}}
						>
							Smart presentation coach
						</span>
					</div>

					{/* Headline */}
					<h1 className="font-display font-800 text-6xl sm:text-7xl md:text-8xl text-white mb-6 animate-float-up delay-100">
						Speak better.
						<br />
						<span className="text-gradient-primary text-glow-primary">
							On your terms.
						</span>
					</h1>

					<p
						className="text-lg sm:text-xl max-w-xl mx-auto mb-10 animate-float-up delay-200"
						style={{
							color: "rgba(255,255,255,0.5)",
							lineHeight: "1.7",
						}}
					>
						Open the studio in your browser (phone or desktop—no
						install). Speak while live metrics track pace and fillers;
						then get written coaching from{" "}
						<span className="text-white/80">your transcript</span>.
						Optional camera for your own preview—analysis is
						transcript-first, not body language.
					</p>

					{/* CTAs */}
					<div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-16 animate-float-up delay-300">
						<Link
							href={session?.user ? "/ai-practice" : "/register"}
						>
							<button
								className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-base hover-lift"
								style={{
									background: "#e5ff00",
									color: "#09090b",
									boxShadow: "0 0 40px rgba(229,255,0,0.25)",
								}}
							>
								<Brain className="w-4 h-4" />
								Start Practicing Free
							</button>
						</Link>
						<Link href="/ai-practice">
							<button
								className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-medium text-base glass-bright hover-lift"
								style={{color: "rgba(255,255,255,0.8)"}}
							>
								<Play
									className="w-4 h-4"
									style={{color: "#e5ff00"}}
								/>
								See how it works
							</button>
						</Link>
					</div>

					{/* Value strip — no vanity counters */}
					<div className="flex flex-wrap justify-center gap-4 animate-float-up delay-400 max-w-3xl mx-auto">
						{[
							{
								title: "Live audience rooms",
								body: "Host or join real people for structured feedback—not only solo practice.",
							},
							{
								title: "Transcript-first coaching",
								body: "WPM, fillers, and pacing from what you said—clear, actionable debriefs.",
							},
							{
								title: "Pro: serious volume",
								body: `Up to ${PRO_AI_MONTHLY_SOFT_CAP} full reports / 30 days (fair use), plus Shop top-ups.`,
							},
						].map((s) => (
							<div
								key={s.title}
								className="text-left px-5 py-4 rounded-xl glass min-w-[220px] max-w-xs flex-1"
								style={{
									border: "1px solid rgba(255,255,255,0.06)",
								}}
							>
								<p className="font-display font-700 text-sm text-white mb-1">
									{s.title}
								</p>
								<p
									className="text-xs leading-relaxed"
									style={{color: "rgba(255,255,255,0.4)"}}
								>
									{s.body}
								</p>
							</div>
						))}
					</div>
				</div>

				{/* Floating mock UI */}
				<div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-3xl px-5 hidden lg:block">
					<div className="relative h-40 overflow-hidden">
						<div
							className="absolute inset-x-0 bottom-0 h-full"
							style={{
								background:
									"linear-gradient(to bottom, transparent, #09090b)",
								zIndex: 2,
							}}
						/>
						<div className="flex items-end justify-center gap-1 h-full pb-4 opacity-40">
							{Array.from({length: 60}).map((_, i) => (
								<div
									key={i}
									className="wave-bar bg-[#e5ff00] rounded-full"
									style={{
										height: `${20 + Math.sin(i * 0.5) * 30 + Math.random() * 20}%`,
										animationDuration: `${0.6 + (i % 5) * 0.15}s`,
										animationDelay: `${(i % 7) * 0.08}s`,
									}}
								/>
							))}
						</div>
					</div>
				</div>
			</section>

			<LandingValueSections />

			{/* ── HOW IT WORKS ─────────────────────────── */}
			<section className="py-32 px-5">
				<div className="max-w-5xl mx-auto">
					<div className="mb-16">
						<div
							className="pill mb-4"
							style={{
								background: "rgba(229,255,0,0.08)",
								color: "#e5ff00",
								border: "1px solid rgba(229,255,0,0.15)",
							}}
						>
							How it works
						</div>
						<h2 className="font-display font-700 text-5xl text-white">
							Three steps to
							<br />a better speaker.
						</h2>
					</div>

					<div className="grid md:grid-cols-3 gap-4">
						{[
							{
								n: "01",
								icon: Mic2,
								color: "#e5ff00",
								title: "Choose audio or optional camera",
								desc: "Audio-only or turn the camera on for your own rehearsal mirror. Pick a topic, hit record—written coaching comes from your transcript and delivery metrics, not facial scoring.",
							},
							{
								n: "02",
								icon: BarChart3,
								color: "#ff6b35",
								title: "Present naturally",
								desc: "Speak freely while live metrics track your WPM, filler words, and silence — overlaid directly on your session.",
							},
							{
								n: "03",
								icon: Brain,
								color: "#a78bfa",
								title: "Get coached from your take",
								desc: "Receive a detailed coaching report in under 60 seconds with scores, specific examples from your transcript, and 3 actionable improvements.",
							},
						].map((step, i) => (
							<div
								key={step.n}
								className="relative p-7 rounded-2xl hover-lift animate-float-up"
								style={{
									background: "rgba(255,255,255,0.02)",
									border: "1px solid rgba(255,255,255,0.06)",
									animationDelay: `${i * 0.1}s`,
								}}
							>
								<div
									className="absolute top-7 right-7 font-display font-800 text-5xl"
									style={{color: "rgba(255,255,255,0.04)"}}
								>
									{step.n}
								</div>
								<div
									className="w-10 h-10 rounded-xl flex items-center justify-center mb-6"
									style={{background: `${step.color}15`}}
								>
									<step.icon
										className="w-5 h-5"
										style={{color: step.color}}
									/>
								</div>
								<h3 className="font-display font-700 text-xl text-white mb-3">
									{step.title}
								</h3>
								<p
									className="text-sm leading-relaxed"
									style={{color: "rgba(255,255,255,0.45)"}}
								>
									{step.desc}
								</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* ── AI STUDIO PREVIEW ─────────────────────── */}
			<section className="py-24 px-5 relative overflow-hidden">
				<div
					className="absolute inset-0 pointer-events-none"
					style={{
						background:
							"radial-gradient(ellipse at 50% 50%, rgba(229,255,0,0.04) 0%, transparent 70%)",
					}}
				/>
				<div className="max-w-5xl mx-auto">
					<div className="grid md:grid-cols-2 gap-12 items-center">
						<div>
							<div
								className="pill mb-5"
								style={{
									background: "rgba(255,107,53,0.1)",
									color: "#ff6b35",
									border: "1px solid rgba(255,107,53,0.2)",
								}}
							>
								Immersive Studio
							</div>
							<h2 className="font-display font-700 text-5xl text-white mb-6">
								Your stage.
								<br />
								Your screen.
							</h2>
							<p
								className="text-base leading-relaxed mb-8"
								style={{color: "rgba(255,255,255,0.5)"}}
							>
								The studio goes full screen. Live metrics
								float over your recording. You see your WPM
								ticking in real time, filler words flagged as
								you say them, and a running transcript below.
								Then — the full report hits.
							</p>
							<ul className="space-y-3 mb-8">
								{[
									"Real-time WPM counter with ideal range indicator",
									"Filler words caught and counted live",
									"Silence detection & pause mapping",
									"Audio-only or optional camera rehearsal",
									"Written coaching from your transcript—fast turnaround",
								].map((f) => (
									<li
										key={f}
										className="flex items-center gap-3 text-sm"
										style={{color: "rgba(255,255,255,0.6)"}}
									>
										<CheckCircle
											className="w-4 h-4 shrink-0"
											style={{color: "#e5ff00"}}
										/>
										{f}
									</li>
								))}
							</ul>
							<Link
								href={
									session?.user ? "/ai-practice" : "/register"
								}
							>
								<button
									className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm hover-lift"
									style={{
										background: "#e5ff00",
										color: "#09090b",
									}}
								>
									Try the studio free{" "}
									<ArrowRight className="w-4 h-4" />
								</button>
							</Link>
						</div>

						{/* Mock studio UI */}
						<div className="relative">
							<div
								className="absolute -inset-8 rounded-3xl pointer-events-none"
								style={{
									background:
										"radial-gradient(circle at 50% 50%, rgba(229,255,0,0.06) 0%, transparent 70%)",
								}}
							/>
							<div
								className="relative rounded-2xl overflow-hidden"
								style={{
									border: "1px solid rgba(255,255,255,0.08)",
									background: "#0d0d10",
								}}
							>
								{/* Studio header */}
								<div
									className="flex items-center justify-between px-5 py-3"
									style={{
										borderBottom:
											"1px solid rgba(255,255,255,0.06)",
									}}
								>
									<div className="flex items-center gap-2">
										<div
											className="w-2 h-2 rounded-full animate-recording"
											style={{background: "#ef4444"}}
										/>
										<span
											className="text-xs font-semibold"
											style={{
												color: "rgba(255,255,255,0.6)",
											}}
										>
											Recording · 02:34
										</span>
									</div>
									<div className="flex gap-2">
										<div
											className="px-2 py-0.5 rounded-md text-xs font-semibold"
											style={{
												background:
													"rgba(229,255,0,0.1)",
												color: "#e5ff00",
											}}
										>
											148 WPM ✓
										</div>
										<div
											className="px-2 py-0.5 rounded-md text-xs font-semibold"
											style={{
												background:
													"rgba(255,107,53,0.1)",
												color: "#ff6b35",
											}}
										>
											3 fillers
										</div>
									</div>
								</div>
								{/* Waveform */}
								<div className="px-5 py-6">
									<div className="flex items-center gap-0.5 h-16 mb-4">
										{Array.from({length: 50}).map(
											(_, i) => (
												<div
													key={i}
													className="wave-bar flex-1 rounded-full"
													style={{
														background:
															i > 40
																? "rgba(229,255,0,0.3)"
																: "#e5ff00",
														height: `${15 + Math.abs(Math.sin(i * 0.7)) * 70 + (i % 3) * 5}%`,
														animationDuration: `${0.5 + (i % 4) * 0.2}s`,
														animationDelay: `${(i % 5) * 0.1}s`,
														opacity:
															i > 40 ? 0.4 : 1,
													}}
												/>
											),
										)}
									</div>
									{/* Transcript */}
									<div
										className="rounded-xl p-4 text-sm leading-relaxed"
										style={{
											background:
												"rgba(255,255,255,0.03)",
										}}
									>
										<span
											style={{
												color: "rgba(255,255,255,0.7)",
											}}
										>
											The key insight here is that most
											presentations fail not because of
											bad content,{" "}
										</span>
										<span
											className="px-1 rounded"
											style={{
												background:
													"rgba(255,107,53,0.25)",
												color: "#ff6b35",
											}}
										>
											um
										</span>
										<span
											style={{
												color: "rgba(255,255,255,0.7)",
											}}
										>
											{" "}
											but because of poor delivery. When
											we look at the data...
										</span>
										<span
											className="inline-block w-0.5 h-4 ml-0.5 animate-recording align-middle"
											style={{background: "#e5ff00"}}
										/>
									</div>
								</div>
								{/* Metrics row */}
								<div
									className="grid grid-cols-3 px-0"
									style={{
										borderTop:
											"1px solid rgba(255,255,255,0.06)",
									}}
								>
									{[
										{label: "Words spoken", value: "342"},
										{label: "Avg WPM", value: "148"},
										{label: "Pauses", value: "4"},
									].map((m) => (
										<div
											key={m.label}
											className="py-3 text-center"
											style={{
												borderRight:
													"1px solid rgba(255,255,255,0.06)",
											}}
										>
											<p className="font-display font-700 text-lg text-white">
												{m.value}
											</p>
											<p
												className="text-xs"
												style={{
													color: "rgba(255,255,255,0.35)",
												}}
											>
												{m.label}
											</p>
										</div>
									))}
								</div>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* ── PRICING ──────────────────────────────── */}
			<section className="py-24 px-5">
				<div className="max-w-4xl mx-auto text-center">
					<div
						className="pill mx-auto mb-5"
						style={{
							background: "rgba(167,139,250,0.08)",
							color: "#a78bfa",
							border: "1px solid rgba(167,139,250,0.15)",
						}}
					>
						Pricing
					</div>
					<h2 className="font-display font-700 text-5xl text-white mb-4">
						Start free.
						<br />
						Upgrade when ready.
					</h2>
					<p
						className="mb-16 text-base max-w-2xl mx-auto"
						style={{color: "rgba(255,255,255,0.4)"}}
					>
						Free includes{" "}
						<strong className="text-white/80">
							5 completed studio runs per month
						</strong>{" "}
						(30-day reset): each run uses the full-screen studio with
						live WPM, fillers, and transcript, then one{" "}
						<strong className="text-white/80">
							compact written insight
						</strong>
						. Pro unlocks deeper full reports and higher monthly
						volume. No credit card to start.
					</p>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto">
						{[
							{
								name: "Free",
								price: "$0",
								per: "",
								desc: "Perfect to get started",
								features: [
									"5 completed studio runs / month (compact insight each time)",
									"Live WPM, fillers & transcript in the studio every run",
									"Audio or optional camera (coaching is transcript-first)",
									"Live audience: join free; host within Free tier caps",
									"Shop packs if you need more runs (sign in to buy)",
								],
								cta: "Start Free",
								ctaLink: "/register",
								highlight: false,
							},
							{
								name: "Pro",
								price: "$9",
								per: "/mo",
								desc: "For committed speakers",
								features: [
									`${PRO_AI_MONTHLY_SOFT_CAP} completed runs / 30 days (fair use) + full reports`,
									"Studio history, compare takes, export report",
									`Hosted live: up to ${PRO_LIVE_HOST_SESSIONS_CAP} new rooms / 30 days (10–15 min) · up to 8 audience seats`,
									"Points-free hosting on Pro; Shop for extra report runs",
									"Priority-style throughput on coaching generation",
								],
								cta: "Get Pro",
								ctaLink: "/pricing",
								highlight: true,
							},
						].map((plan) => (
							<div
								key={plan.name}
								className={`relative p-7 rounded-2xl text-left flex flex-col hover-lift`}
								style={{
									background: plan.highlight
										? "rgba(229,255,0,0.04)"
										: "rgba(255,255,255,0.02)",
									border: plan.highlight
										? "1px solid rgba(229,255,0,0.25)"
										: "1px solid rgba(255,255,255,0.06)",
									boxShadow: plan.highlight
										? "0 0 60px rgba(229,255,0,0.06)"
										: "none",
								}}
							>
								{plan.highlight && (
									<div
										className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold"
										style={{
											background: "#e5ff00",
											color: "#09090b",
										}}
									>
										Most Popular
									</div>
								)}
								<div className="mb-6">
									<p
										className="text-sm font-semibold mb-1"
										style={{color: "rgba(255,255,255,0.5)"}}
									>
										{plan.name}
									</p>
									<div className="flex items-baseline gap-0.5">
										<span className="font-display font-800 text-4xl text-white">
											{plan.price}
										</span>
										<span
											className="text-sm"
											style={{
												color: "rgba(255,255,255,0.4)",
											}}
										>
											{plan.per}
										</span>
									</div>
									<p
										className="text-xs mt-1.5"
										style={{
											color: "rgba(255,255,255,0.35)",
										}}
									>
										{plan.desc}
									</p>
								</div>
								<ul className="space-y-2.5 flex-1 mb-6">
									{plan.features.map((f) => (
										<li
											key={f}
											className="flex items-center gap-2.5 text-sm"
											style={{
												color: "rgba(255,255,255,0.6)",
											}}
										>
											<div
												className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
												style={{
													background:
														"rgba(229,255,0,0.1)",
												}}
											>
												<CheckCircle
													className="w-2.5 h-2.5"
													style={{color: "#e5ff00"}}
												/>
											</div>
											{f}
										</li>
									))}
								</ul>
								<Link href={plan.ctaLink}>
									<button
										className="w-full py-2.5 rounded-xl font-semibold text-sm transition-all hover:opacity-90"
										style={
											plan.highlight
												? {
														background: "#e5ff00",
														color: "#09090b",
													}
												: {
														background:
															"rgba(255,255,255,0.06)",
														color: "rgba(255,255,255,0.8)",
														border: "1px solid rgba(255,255,255,0.08)",
													}
										}
									>
										{plan.cta}
									</button>
								</Link>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* ── SECONDARY FEATURES ────────────────────── */}
			<section
				className="py-20 px-5"
				style={{borderTop: "1px solid rgba(255,255,255,0.04)"}}
			>
				<div className="max-w-5xl mx-auto">
					<p
						className="text-xs font-semibold tracking-widest uppercase text-center mb-10"
						style={{color: "rgba(255,255,255,0.25)"}}
					>
						Also included
					</p>
					<div className="grid md:grid-cols-3 gap-4">
						{[
							{
								icon: Users,
								title: "Live Audience Sessions",
								desc: "Host live presentations to real audiences and collect structured feedback from every attendee.",
								tag: "Pro only",
							},
							{
								icon: BarChart3,
								title: "Points Leaderboard",
								desc: "Earn points by attending and giving quality feedback. A community economy that rewards participation.",
								tag: "All tiers",
							},
							{
								icon: Clock,
								title: "Session Recordings & History",
								desc: "All your sessions are saved forever with full transcripts. Track your progress over time and review past performances.",
								tag: "Pro only",
							},
						].map((f) => (
							<div
								key={f.title}
								className="p-6 rounded-xl"
								style={{
									background: "rgba(255,255,255,0.015)",
									border: "1px solid rgba(255,255,255,0.05)",
								}}
							>
								<div className="flex items-start justify-between mb-4">
									<div
										className="w-9 h-9 rounded-lg flex items-center justify-center"
										style={{
											background:
												"rgba(255,255,255,0.05)",
										}}
									>
										<f.icon
											className="w-4 h-4"
											style={{
												color: "rgba(255,255,255,0.5)",
											}}
										/>
									</div>
									<span
										className="text-xs px-2 py-0.5 rounded-full"
										style={{
											background:
												"rgba(255,255,255,0.05)",
											color: "rgba(255,255,255,0.35)",
										}}
									>
										{f.tag}
									</span>
								</div>
								<h3 className="font-semibold text-sm text-white mb-2">
									{f.title}
								</h3>
								<p
									className="text-xs leading-relaxed"
									style={{color: "rgba(255,255,255,0.35)"}}
								>
									{f.desc}
								</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* ── CTA ──────────────────────────────────── */}
			<section className="py-28 px-5 relative overflow-hidden">
				<div
					className="absolute inset-0 pointer-events-none"
					style={{
						background:
							"radial-gradient(ellipse at 50% 100%, rgba(229,255,0,0.05) 0%, transparent 60%)",
					}}
				/>
				<div className="max-w-2xl mx-auto text-center relative z-10">
					<h2 className="font-display font-800 text-6xl text-white mb-6">
						Ready to level up?
					</h2>
					<p
						className="text-lg mb-10 max-w-xl mx-auto"
						style={{color: "rgba(255,255,255,0.4)"}}
					>
						Five free completed studio runs each month with compact
						insights—live metrics every time. No credit card. No
						fluff.
					</p>
					<Link href={session?.user ? "/ai-practice" : "/register"}>
						<button
							className="group flex items-center gap-3 px-8 py-4 rounded-xl font-bold text-lg mx-auto hover-lift"
							style={{
								background: "#e5ff00",
								color: "#09090b",
								boxShadow: "0 0 60px rgba(229,255,0,0.2)",
							}}
						>
							<Brain className="w-5 h-5" />
							Start coaching yourself
							<ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
						</button>
					</Link>
				</div>
			</section>

			{/* ── FOOTER ──────────────────────────────── */}
			<footer
				className="py-10 px-5"
				style={{borderTop: "1px solid rgba(255,255,255,0.05)"}}
			>
				<div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
					<Link href="/" className="inline-flex">
						<KlariSpeakMark size="sm" />
					</Link>
					<p
						className="text-xs"
						style={{color: "rgba(255,255,255,0.25)"}}
					>
						© 2026 KlariSpeak. Practice-first presentation coaching.
					</p>
					<div
						className="flex gap-5 text-xs"
						style={{color: "rgba(255,255,255,0.3)"}}
					>
						<Link
							href="/pricing"
							className="hover:text-white transition-colors"
						>
							Pricing
						</Link>
						<Link
							href="/sessions"
							className="hover:text-white transition-colors"
						>
							Live Sessions
						</Link>
						<Link
							href="/login"
							className="hover:text-white transition-colors"
						>
							Login
						</Link>
					</div>
				</div>
			</footer>
		</div>
	);
}
