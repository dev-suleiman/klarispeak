"use client";
import {useState} from "react";
import {signIn, useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {Mic2, Eye, EyeOff, ArrowRight} from "lucide-react";
import {useToast} from "@/components/ui/toast";

export default function LoginPage() {
	const router = useRouter();
	const {addToast} = useToast();
	const {data: session, status} = useSession();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPass, setShowPass] = useState(false);
	const [loading, setLoading] = useState(false);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setLoading(true);
		try {
			const result = await signIn("credentials", {
				email,
				password,
				redirect: false,
			});
			
			console.log("SignIn result:", {
				ok: result?.ok,
				error: result?.error,
				status: result?.status,
			});
			
			if (result?.error) {
				addToast({type: "error", message: "Invalid email or password"});
				setLoading(false);
				return;
			}
			
			if (result?.ok) {
				console.log("SignIn successful, session status:", status);
				// NextAuth with redirect: false still sets the cookie, just give it time
				await new Promise(resolve => setTimeout(resolve, 1500));
				console.log("Redirecting to /ai-practice");
				router.push("/ai-practice");
				return;
			}
			
			// Fallback
			addToast({type: "error", message: "Sign in failed"});
			setLoading(false);
		} catch (error) {
			console.error("Sign in error:", error);
			addToast({type: "error", message: "An error occurred. Please try again."});
			setLoading(false);
		}
	}

	const inputStyle = {
		width: "100%",
		padding: "10px 14px",
		borderRadius: "10px",
		fontSize: "14px",
		background: "rgba(255,255,255,0.04)",
		border: "1px solid rgba(255,255,255,0.08)",
		color: "#fafafa",
		outline: "none",
		fontFamily: "var(--font-sans)",
	};

	return (
		<div className="min-h-screen flex" style={{background: "#09090b"}}>
			{/* Left panel */}
			<div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12">
				<div
					className="absolute inset-0"
					style={{
						background:
							"linear-gradient(135deg, #0d0d10 0%, #111116 100%)",
					}}
				/>
				<div
					className="absolute inset-0"
					style={{
						backgroundImage:
							"linear-gradient(rgba(229,255,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(229,255,0,0.04) 1px, transparent 1px)",
						backgroundSize: "50px 50px",
					}}
				/>
				<div
					className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full"
					style={{
						background:
							"radial-gradient(circle, rgba(229,255,0,0.08) 0%, transparent 70%)",
					}}
				/>
				<div className="relative z-10 max-w-xs">
					<div className="flex items-center gap-2.5 mb-12">
						<div
							className="w-8 h-8 rounded-lg flex items-center justify-center"
							style={{background: "#e5ff00"}}
						>
							<Mic2
								className="w-4 h-4"
								style={{color: "#09090b"}}
							/>
						</div>
						<span className="font-display font-700 text-xl text-white">
							KlariSpeak
						</span>
					</div>
					<h2 className="font-display font-700 text-4xl text-white mb-4">
						Welcome back,
						<br />
						speaker.
					</h2>
					<p
						className="text-sm leading-relaxed"
						style={{color: "rgba(255,255,255,0.4)"}}
					>
						Your AI coach is ready. Pick up right where you left
						off.
					</p>
					<div className="mt-10 space-y-3">
						{[
							"Unlimited session history",
							"AI coaching reports saved",
							"Track your progress over time",
						].map((f) => (
							<div
								key={f}
								className="flex items-center gap-3 text-sm"
								style={{color: "rgba(255,255,255,0.5)"}}
							>
								<div
									className="w-1.5 h-1.5 rounded-full"
									style={{background: "#e5ff00"}}
								/>
								{f}
							</div>
						))}
					</div>
				</div>
			</div>

			{/* Right panel */}
			<div className="flex-1 flex items-center justify-center p-6">
				<div className="w-full max-w-sm">
					<div className="lg:hidden flex items-center gap-2.5 mb-10">
						<div
							className="w-7 h-7 rounded-lg flex items-center justify-center"
							style={{background: "#e5ff00"}}
						>
							<Mic2
								className="w-3.5 h-3.5"
								style={{color: "#09090b"}}
							/>
						</div>
						<span className="font-display font-700 text-lg text-white">
							KlariSpeak
						</span>
					</div>

					<h1 className="font-display font-700 text-3xl text-white mb-1">
						Sign in
					</h1>
					<p
						className="text-sm mb-8"
						style={{color: "rgba(255,255,255,0.4)"}}
					>
						No account?{" "}
						<Link
							href="/register"
							className="underline hover:text-white transition-colors"
							style={{color: "#e5ff00"}}
						>
							Create one free
						</Link>
					</p>

					{/* Google */}
					<button
						onClick={() =>
							signIn("google", {callbackUrl: "/ai-practice"})
						}
						className="w-full flex items-center justify-center gap-3 py-3 rounded-xl text-sm font-medium mb-5 transition-all hover:opacity-80"
						style={{
							background: "rgba(255,255,255,0.05)",
							color: "rgba(255,255,255,0.8)",
							border: "1px solid rgba(255,255,255,0.08)",
						}}
					>
						<svg className="w-5 h-5" viewBox="0 0 24 24">
							<path
								fill="#4285F4"
								d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
							/>
							<path
								fill="#34A853"
								d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
							/>
							<path
								fill="#FBBC05"
								d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
							/>
							<path
								fill="#EA4335"
								d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
							/>
						</svg>
						Continue with Google
					</button>

					<div className="relative mb-5">
						<div className="absolute inset-0 flex items-center">
							<div
								className="w-full"
								style={{
									height: "1px",
									background: "rgba(255,255,255,0.06)",
								}}
							/>
						</div>
						<div
							className="relative flex justify-center text-xs"
							style={{color: "rgba(255,255,255,0.25)"}}
						>
							<span
								style={{
									background: "#09090b",
									padding: "0 12px",
								}}
							>
								or email
							</span>
						</div>
					</div>

					<form onSubmit={handleSubmit} className="space-y-3">
						<input
							type="email"
							placeholder="Email address"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							required
							style={inputStyle}
						/>
						<div className="relative">
							<input
								type={showPass ? "text" : "password"}
								placeholder="Password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								required
								style={{...inputStyle, paddingRight: "42px"}}
							/>
							<button
								type="button"
								onClick={() => setShowPass(!showPass)}
								className="absolute right-3 top-1/2 -translate-y-1/2"
								style={{color: "rgba(255,255,255,0.3)"}}
							>
								{showPass ? (
									<EyeOff className="w-4 h-4" />
								) : (
									<Eye className="w-4 h-4" />
								)}
							</button>
						</div>
						<button
							type="submit"
							disabled={loading}
							className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-50"
							style={{background: "#e5ff00", color: "#09090b"}}
						>
							{loading ? (
								"Signing in..."
							) : (
								<>
									<span>Sign in</span>
									<ArrowRight className="w-4 h-4" />
								</>
							)}
						</button>
					</form>
					<Link
						href="/forgot-password"
						className="block text-center text-xs mt-4 hover:text-white transition-colors"
						style={{color: "rgba(255,255,255,0.3)"}}
					>
						Forgot password?
					</Link>
				</div>
			</div>
		</div>
	);
}
