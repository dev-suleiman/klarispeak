// "use client";
// import { useState, useEffect, useRef, useCallback } from "react";
// import { useSession } from "next-auth/react";
// import { useRouter } from "next/navigation";
// import Link from "next/link";
// import {
//   Brain, Mic, MicOff, Video, VideoOff, Play, Square,
//   ArrowRight, Clock, Zap, AlertCircle, ChevronRight, BarChart3, History
// } from "lucide-react";
// import { useToast } from "@/components/ui/toast";

// const FILLER_WORDS = ["um", "uh", "like", "you know", "basically", "literally", "actually", "right", "so"];

// function countFillers(text: string): Record<string, number> {
//   const lower = text.toLowerCase();
//   const counts: Record<string, number> = {};
//   for (const w of FILLER_WORDS) {
//     const m = lower.match(new RegExp(`\\b${w}\\b`, "g"));
//     if (m?.length) counts[w] = m.length;
//   }
//   return counts;
// }

// type Phase = "hub" | "setup" | "recording" | "processing";
// type Mode = "audio" | "video";

// // ── Waveform visualizer ──────────────────────────
// function WaveformVisualizer({ active, analyser }: { active: boolean; analyser: AnalyserNode | null }) {
//   const canvasRef = useRef<HTMLCanvasElement>(null);
//   const rafRef = useRef<number>();

//   useEffect(() => {
//     const canvas = canvasRef.current;
//     if (!canvas || !active || !analyser) return;
//     const ctx = canvas.getContext("2d")!;
//     const bufferLength = analyser.frequencyBinCount;
//     const dataArray = new Uint8Array(bufferLength);

//     function draw() {
//       rafRef.current = requestAnimationFrame(draw);
//       analyser.getByteTimeDomainData(dataArray);
//       ctx.clearRect(0, 0, canvas.width, canvas.height);

//       const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
//       gradient.addColorStop(0, "rgba(229,255,0,0.2)");
//       gradient.addColorStop(0.5, "#e5ff00");
//       gradient.addColorStop(1, "rgba(229,255,0,0.2)");

//       ctx.lineWidth = 2;
//       ctx.strokeStyle = gradient;
//       ctx.shadowBlur = 12;
//       ctx.shadowColor = "#e5ff00";
//       ctx.beginPath();

//       const sliceWidth = canvas.width / bufferLength;
//       let x = 0;
//       for (let i = 0; i < bufferLength; i++) {
//         const v = dataArray[i] / 128.0;
//         const y = (v * canvas.height) / 2;
//         i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
//         x += sliceWidth;
//       }
//       ctx.lineTo(canvas.width, canvas.height / 2);
//       ctx.stroke();
//     }
//     draw();
//     return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
//   }, [active, analyser]);

//   if (!active) {
//     return (
//       <div className="w-full h-full flex items-center justify-center">
//         <div className="flex items-end gap-1 h-16">
//           {Array.from({ length: 40 }).map((_, i) => (
//             <div key={i} className="w-1 rounded-full wave-bar"
//               style={{
//                 background: "rgba(229,255,0,0.15)",
//                 height: `${20 + Math.abs(Math.sin(i * 0.5)) * 60}%`,
//                 animationDuration: `${0.7 + (i % 5) * 0.15}s`,
//                 animationDelay: `${(i % 7) * 0.08}s`,
//               }} />
//           ))}
//         </div>
//       </div>
//     );
//   }

//   return <canvas ref={canvasRef} className="w-full h-full" style={{ imageRendering: "crisp-edges" }} />;
// }

// // ── Main component ───────────────────────────────
// export default function AIPracticePage() {
//   const { data: session } = useSession();
//   const router = useRouter();
//   const { addToast } = useToast();

//   const [phase, setPhase] = useState<Phase>("hub");
//   const [mode, setMode] = useState<Mode>("audio");
//   const [topic, setTopic] = useState("");
//   const [elapsed, setElapsed] = useState(0);
//   const [transcript, setTranscript] = useState("");
//   const [interimText, setInterimText] = useState("");
//   const [fillerCounts, setFillerCounts] = useState<Record<string, number>>({});
//   const [wpm, setWpm] = useState(0);
//   const [pastSessions, setPastSessions] = useState<any[]>([]);
//   const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
//   const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

//   const recognitionRef = useRef<any>(null);
//   const timerRef = useRef<ReturnType<typeof setInterval>>();
//   const startTimeRef = useRef(0);
//   const videoRef = useRef<HTMLVideoElement>(null);
//   const audioCtxRef = useRef<AudioContext | null>(null);

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetch("/api/ai-sessions").then(r => r.json()).then(d => setPastSessions(d.data ?? []));
//     }
//   }, [session?.user?.id]);

//   // Attach video stream to element
//   useEffect(() => {
//     if (videoRef.current && videoStream) videoRef.current.srcObject = videoStream;
//   }, [videoStream]);

//   async function startRecording() {
//     const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
//     if (!SpeechRecognition) {
//       addToast({ type: "error", message: "Speech recognition needs Chrome or Edge." });
//       return;
//     }

//     // Get media
//     try {
//       const constraints = mode === "video"
//         ? { audio: true, video: { width: { ideal: 1280 }, height: { ideal: 720 } } }
//         : { audio: true };
//       const stream = await navigator.mediaDevices.getUserMedia(constraints);
//       if (mode === "video") setVideoStream(stream);

//       // Audio analyser
//       const audioCtx = new AudioContext();
//       audioCtxRef.current = audioCtx;
//       const source = audioCtx.createMediaStreamSource(stream);
//       const analyserNode = audioCtx.createAnalyser();
//       analyserNode.fftSize = 2048;
//       source.connect(analyserNode);
//       setAnalyser(analyserNode);
//     } catch {
//       addToast({ type: "error", message: "Microphone access denied. Please allow it in your browser." });
//       return;
//     }

//     // Speech recognition
//     const rec = new SpeechRecognition();
//     rec.continuous = true;
//     rec.interimResults = true;
//     rec.lang = "en-US";

//     let finalTranscript = "";
//     rec.onresult = (e: any) => {
//       let interim = "";
//       for (let i = e.resultIndex; i < e.results.length; i++) {
//         const t = e.results[i][0].transcript;
//         if (e.results[i].isFinal) finalTranscript += t + " ";
//         else interim = t;
//       }
//       setTranscript(finalTranscript);
//       setInterimText(interim);
//       setFillerCounts(countFillers(finalTranscript + interim));
//       const words = (finalTranscript + interim).trim().split(/\s+/).filter(Boolean).length;
//       const mins = (Date.now() - startTimeRef.current) / 60000;
//       setWpm(mins > 0.05 ? Math.round(words / mins) : 0);
//     };

//     rec.start();
//     recognitionRef.current = rec;
//     startTimeRef.current = Date.now();
//     setPhase("recording");
//     timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
//   }

//   const stopAndAnalyze = useCallback(async () => {
//     recognitionRef.current?.stop();
//     clearInterval(timerRef.current);
//     videoStream?.getTracks().forEach(t => t.stop());
//     audioCtxRef.current?.close();
//     setVideoStream(null);
//     setAnalyser(null);
//     setPhase("processing");

//     const fullText = transcript + interimText;
//     const words = fullText.trim().split(/\s+/).filter(Boolean);
//     const durationSecs = Math.round((Date.now() - startTimeRef.current) / 1000);
//     const avgWpm = durationSecs > 0 ? Math.round((words.length / durationSecs) * 60) : 0;

//     if (words.length < 15) {
//       addToast({ type: "error", message: "Too short — speak for at least 30 seconds." });
//       setPhase("setup");
//       return;
//     }

//     try {
//       const res = await fetch("/api/ai-sessions", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           topic, durationSecs, transcriptRaw: fullText,
//           wordCount: words.length, avgWpm,
//           fillerWords: fillerCounts, pauseCount: 0,
//         }),
//       });
//       const data = await res.json();
//       if (!res.ok) throw new Error(data.error);
//       router.push(`/ai-practice/${data.data.id}/report`);
//     } catch (err: any) {
//       addToast({ type: "error", message: err.message });
//       setPhase("setup");
//     }
//   }, [transcript, interimText, fillerCounts, topic, router, addToast, videoStream]);

//   const fmt = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
//   const totalFillers = Object.values(fillerCounts).reduce((a, b) => a + b, 0);
//   const wpmStatus = wpm === 0 ? null : wpm < 110 ? "slow" : wpm > 175 ? "fast" : "good";

//   // ── HUB ───────────────────────────────────────
//   if (phase === "hub") return (
//     <div className="min-h-screen px-5 py-12 pb-24 md:pb-12" style={{ color: "#fafafa" }}>
//       <div className="w-full max-w-5xl mx-auto">
//         {/* Header */}
//         <div className="mb-12">
//           <div className="pill mb-4" style={{ background: "rgba(229,255,0,0.08)", color: "#e5ff00", border: "1px solid rgba(229,255,0,0.15)" }}>
//             AI Coaching Studio
//           </div>
//           <h1 className="font-display font-800 text-5xl text-white mb-3">Practice. Improve.<br />Repeat.</h1>
//           <p className="text-base" style={{ color: "rgba(255,255,255,0.4)" }}>5 free sessions every month. Pick a topic. Hit record. Get coached.</p>
//         </div>

//         <div className="grid md:grid-cols-3 gap-5">
//           {/* Start card */}
//           <div className="md:col-span-2">
//             <div className="rounded-2xl p-8" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
//               <h2 className="font-display font-700 text-2xl text-white mb-2">New Session</h2>
//               <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.4)" }}>What are you presenting about today?</p>

//               <input
//                 value={topic}
//                 onChange={e => setTopic(e.target.value)}
//                 placeholder="e.g. Pitch for Series A funding"
//                 className="w-full px-4 py-3 rounded-xl text-sm text-white outline-none mb-5 focus:ring-2"
//                 style={{
//                   background: "rgba(255,255,255,0.04)",
//                   border: "1px solid rgba(255,255,255,0.08)",
//                   fontFamily: "var(--font-sans)",
//                   "--tw-ring-color": "#e5ff00",
//                 } as any}
//                 onKeyDown={e => e.key === "Enter" && topic.trim() && setPhase("setup")}
//               />

//               {/* Mode selector */}
//               <p className="text-xs font-semibold mb-3 uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.3)" }}>Recording mode</p>
//               <div className="grid grid-cols-2 gap-3 mb-6">
//                 {([
//                   { id: "audio" as Mode, icon: Mic, title: "Audio Only", desc: "Microphone recording. Lighter, faster." },
//                   { id: "video" as Mode, icon: Video, title: "Audio + Video", desc: "Camera + mic. Full immersion." },
//                 ] as const).map(m => (
//                   <button key={m.id} onClick={() => setMode(m.id)}
//                     className="p-4 rounded-xl text-left transition-all"
//                     style={{
//                       background: mode === m.id ? "rgba(229,255,0,0.06)" : "rgba(255,255,255,0.02)",
//                       border: mode === m.id ? "1px solid rgba(229,255,0,0.3)" : "1px solid rgba(255,255,255,0.06)",
//                     }}>
//                     <div className="flex items-center gap-2 mb-1.5">
//                       <m.icon className="w-4 h-4" style={{ color: mode === m.id ? "#e5ff00" : "rgba(255,255,255,0.4)" }} />
//                       <span className="text-sm font-semibold" style={{ color: mode === m.id ? "#e5ff00" : "rgba(255,255,255,0.7)" }}>{m.title}</span>
//                     </div>
//                     <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>{m.desc}</p>
//                   </button>
//                 ))}
//               </div>

//               <button
//                 onClick={() => topic.trim() && setPhase("setup")}
//                 disabled={!topic.trim()}
//                 className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed"
//                 style={{ background: "#e5ff00", color: "#09090b" }}>
//                 <Play className="w-4 h-4" /> Continue to Studio
//               </button>

//               {!session?.user && (
//                 <p className="text-center text-xs mt-4" style={{ color: "rgba(255,255,255,0.3)" }}>
//                   <Link href="/login" className="underline hover:text-white">Sign in</Link> to save your sessions
//                 </p>
//               )}
//             </div>
//           </div>

//           {/* Past sessions sidebar */}
//           <div className="space-y-4">
//             <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
//               <div className="flex items-center gap-2 mb-4">
//                 <History className="w-4 h-4" style={{ color: "rgba(255,255,255,0.4)" }} />
//                 <p className="text-sm font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>Recent sessions</p>
//               </div>
//               {pastSessions.length === 0 ? (
//                 <div className="text-center py-6">
//                   <p className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>No sessions yet. Start your first one!</p>
//                 </div>
//               ) : (
//                 <div className="space-y-2">
//                   {pastSessions.slice(0, 5).map((s: any) => (
//                     <Link key={s.id} href={`/ai-practice/${s.id}/report`}>
//                       <div className="p-3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer">
//                         <div className="flex items-center justify-between mb-0.5">
//                           <p className="text-xs font-medium text-white truncate max-w-[120px]">{s.topic}</p>
//                           {s.report && (
//                             <span className="text-xs font-bold" style={{ color: "#e5ff00" }}>
//                               {s.report.overallScore?.toFixed(0)}
//                             </span>
//                           )}
//                         </div>
//                         <p className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
//                           {new Date(s.createdAt).toLocaleDateString()}
//                         </p>
//                       </div>
//                     </Link>
//                   ))}
//                 </div>
//               )}
//             </div>

//             {/* Tips */}
//             <div className="rounded-2xl p-5" style={{ background: "rgba(229,255,0,0.03)", border: "1px solid rgba(229,255,0,0.08)" }}>
//               <p className="text-xs font-semibold mb-3" style={{ color: "#e5ff00" }}>💡 Quick tips</p>
//               {["Aim for 130–160 words/minute", "Pause instead of saying 'um'", "Look at the camera, not the screen"].map(t => (
//                 <p key={t} className="text-xs mb-1.5" style={{ color: "rgba(255,255,255,0.35)" }}>· {t}</p>
//               ))}
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );

//   // ── SETUP ─────────────────────────────────────
//   if (phase === "setup") return (
//     <div className="min-h-screen flex items-center justify-center px-5">
//       <div className="w-full max-w-md text-center">
//         <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
//           style={{ background: "rgba(229,255,0,0.08)", border: "1px solid rgba(229,255,0,0.2)" }}>
//           {mode === "video" ? <Video className="w-8 h-8" style={{ color: "#e5ff00" }} /> : <Mic className="w-8 h-8" style={{ color: "#e5ff00" }} />}
//         </div>
//         <h2 className="font-display font-700 text-3xl text-white mb-2">Ready to record?</h2>
//         <p className="text-sm mb-1" style={{ color: "#e5ff00" }}>{topic}</p>
//         <p className="text-sm mb-8" style={{ color: "rgba(255,255,255,0.4)" }}>
//           {mode === "video" ? "Camera + microphone access will be requested." : "Microphone access will be requested."} Speak naturally.
//         </p>
//         <div className="flex gap-3 justify-center">
//           <button onClick={() => setPhase("hub")} className="px-5 py-2.5 rounded-xl text-sm font-medium"
//             style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.08)" }}>
//             ← Back
//           </button>
//           <button onClick={startRecording}
//             className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all"
//             style={{ background: "#e5ff00", color: "#09090b" }}>
//             <Mic className="w-4 h-4" /> Start Recording
//           </button>
//         </div>
//         <p className="mt-5 text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>Works best in Chrome or Edge</p>
//       </div>
//     </div>
//   );

//   // ── RECORDING — IMMERSIVE FULLSCREEN ─────────
//   if (phase === "recording") return (
//     <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#06060a" }}>
//       {/* Grid overlay */}
//       <div className="absolute inset-0 pointer-events-none opacity-20" style={{
//         backgroundImage: "linear-gradient(rgba(229,255,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(229,255,0,0.05) 1px, transparent 1px)",
//         backgroundSize: "40px 40px",
//       }} />

//       {/* Video feed (if enabled) */}
//       {mode === "video" && videoStream && (
//         <div className="absolute inset-0">
//           <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover opacity-25" />
//           <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(6,6,10,0.6), rgba(6,6,10,0.85))" }} />
//         </div>
//       )}

//       {/* Top bar */}
//       <div className="relative z-10 flex items-center justify-between px-6 py-4"
//         style={{ borderBottom: "1px solid rgba(229,255,0,0.1)" }}>
//         <div className="flex items-center gap-3">
//           <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
//             style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)" }}>
//             <div className="w-2 h-2 rounded-full animate-recording" style={{ background: "#ef4444" }} />
//             <span className="text-xs font-bold" style={{ color: "#ef4444" }}>REC</span>
//           </div>
//           <span className="font-display font-700 text-2xl text-white">{fmt(elapsed)}</span>
//         </div>

//         <div className="flex-1 text-center hidden sm:block">
//           <p className="text-sm font-medium truncate max-w-xs mx-auto" style={{ color: "rgba(255,255,255,0.5)" }}>{topic}</p>
//         </div>

//         {/* Live metrics */}
//         <div className="flex items-center gap-3">
//           <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
//             style={{
//               background: wpmStatus === "good" ? "rgba(229,255,0,0.1)" : wpmStatus === "slow" ? "rgba(59,130,246,0.1)" : wpmStatus === "fast" ? "rgba(239,68,68,0.1)" : "rgba(255,255,255,0.05)",
//               border: `1px solid ${wpmStatus === "good" ? "rgba(229,255,0,0.25)" : wpmStatus === "slow" ? "rgba(59,130,246,0.25)" : wpmStatus === "fast" ? "rgba(239,68,68,0.25)" : "rgba(255,255,255,0.08)"}`,
//             }}>
//             <span className="text-xs font-bold" style={{ color: wpmStatus === "good" ? "#e5ff00" : wpmStatus === "slow" ? "#60a5fa" : wpmStatus === "fast" ? "#f87171" : "rgba(255,255,255,0.4)" }}>
//               {wpm > 0 ? `${wpm} WPM` : "-- WPM"}
//             </span>
//           </div>
//           {totalFillers > 0 && (
//             <div className="px-3 py-1.5 rounded-lg" style={{ background: "rgba(255,107,53,0.1)", border: "1px solid rgba(255,107,53,0.25)" }}>
//               <span className="text-xs font-bold" style={{ color: "#ff6b35" }}>{totalFillers} filler{totalFillers > 1 ? "s" : ""}</span>
//             </div>
//           )}
//           <button onClick={stopAndAnalyze}
//             className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:opacity-90"
//             style={{ background: "#e5ff00", color: "#09090b" }}>
//             <Square className="w-3.5 h-3.5 fill-current" /> Stop & Analyze
//           </button>
//         </div>
//       </div>

//       {/* Main content */}
//       <div className="relative z-10 flex-1 flex flex-col px-6 py-6 overflow-hidden">
//         {/* Waveform */}
//         <div className="flex-1 flex items-center justify-center mb-6" style={{ minHeight: 0 }}>
//           <div className="w-full max-w-2xl h-32">
//             <WaveformVisualizer active={true} analyser={analyser} />
//           </div>
//         </div>

//         {/* Live transcript */}
//         <div className="w-full max-w-3xl mx-auto">
//           <div className="rounded-2xl p-5 overflow-y-auto" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", maxHeight: "30vh" }}>
//             <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.5)", fontFamily: "var(--font-sans)" }}>
//               {transcript.split(" ").map((word, i) => {
//                 const isF = FILLER_WORDS.includes(word.toLowerCase().replace(/[^a-z]/g, ""));
//                 return (
//                   <span key={i} className={isF ? "px-0.5 rounded" : ""} style={isF ? { background: "rgba(255,107,53,0.25)", color: "#ff6b35" } : { color: "rgba(255,255,255,0.65)" }}>
//                     {word}{" "}
//                   </span>
//                 );
//               })}
//               <span style={{ color: "rgba(255,255,255,0.4)" }}>{interimText}</span>
//               <span className="inline-block w-0.5 h-4 ml-0.5 animate-recording align-middle" style={{ background: "#e5ff00" }} />
//             </p>
//             {!transcript && !interimText && (
//               <p className="text-sm italic" style={{ color: "rgba(255,255,255,0.2)" }}>Listening... start speaking when ready.</p>
//             )}
//           </div>

//           {/* Filler breakdown */}
//           {Object.keys(fillerCounts).length > 0 && (
//             <div className="flex flex-wrap gap-2 mt-3">
//               {Object.entries(fillerCounts).map(([word, count]) => (
//                 <span key={word} className="text-xs px-2.5 py-1 rounded-full font-semibold"
//                   style={{ background: "rgba(255,107,53,0.12)", color: "#ff6b35", border: "1px solid rgba(255,107,53,0.2)" }}>
//                   &ldquo;{word}&rdquo; ×{count}
//                 </span>
//               ))}
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Bottom stats bar */}
//       <div className="relative z-10 grid grid-cols-3 divide-x px-0"
//         style={{ borderTop: "1px solid rgba(255,255,255,0.06)", divideColor: "rgba(255,255,255,0.06)" }}>
//         {[
//           { label: "Words spoken", value: (transcript + interimText).trim().split(/\s+/).filter(Boolean).length.toString() },
//           { label: "WPM status", value: wpmStatus === "good" ? "✓ Perfect" : wpmStatus === "slow" ? "Too slow" : wpmStatus === "fast" ? "Too fast" : "Warming up" },
//           { label: "Filler words", value: totalFillers.toString() },
//         ].map((m, i) => (
//           <div key={m.label} className="py-3 text-center" style={{ borderRight: i < 2 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
//             <p className="font-display font-700 text-xl text-white">{m.value}</p>
//             <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>{m.label}</p>
//           </div>
//         ))}
//       </div>
//     </div>
//   );

//   // ── PROCESSING ─────────────────────────────────
//   return (
//     <div className="min-h-screen flex items-center justify-center px-5">
//       <div className="text-center">
//         <div className="relative w-20 h-20 mx-auto mb-8">
//           <div className="absolute inset-0 rounded-full animate-spin-slow" style={{ border: "2px solid transparent", borderTopColor: "#e5ff00", borderRightColor: "rgba(229,255,0,0.3)" }} />
//           <div className="absolute inset-3 rounded-full flex items-center justify-center" style={{ background: "rgba(229,255,0,0.05)" }}>
//             <Brain className="w-7 h-7" style={{ color: "#e5ff00" }} />
//           </div>
//         </div>
//         <h2 className="font-display font-700 text-3xl text-white mb-3">Analyzing your session</h2>
//         <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>Claude is reviewing your transcript and building your coaching report.</p>
//         <p className="text-xs mt-2" style={{ color: "rgba(255,255,255,0.25)" }}>Usually takes 20–40 seconds</p>
//         <div className="flex justify-center gap-1.5 mt-8">
//           {[0, 1, 2, 3, 4].map(i => (
//             <div key={i} className="w-1.5 h-1.5 rounded-full wave-bar"
//               style={{ background: "#e5ff00", animationDelay: `${i * 0.15}s`, animationDuration: "1s" }} />
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }

"use client";
import {useState, useEffect, useRef, useCallback} from "react";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {Brain, Mic, Video, Play, Square, History, Sparkles} from "lucide-react";
import {useToast} from "@/components/ui/toast";
import {
	pickRandomPracticeTopics,
	PRACTICE_TOPIC_POOL,
	randomPracticeTopic,
} from "@/data/practice-topic-pool";

const FILLER_WORDS = [
	"um",
	"uh",
	"like",
	"you know",
	"basically",
	"literally",
	"actually",
	"right",
	"so",
];

function countFillers(text: string): Record<string, number> {
	const lower = text.toLowerCase();
	const counts: Record<string, number> = {};
	for (const w of FILLER_WORDS) {
		const m = lower.match(new RegExp(`\\b${w}\\b`, "g"));
		if (m?.length) counts[w] = m.length;
	}
	return counts;
}

/** WebKit on iPhone/iPad mishandles `continuous`; single-phrase + onend restart is the usual workaround. */
function isAppleTouchDevice(): boolean {
	if (typeof navigator === "undefined") return false;
	return (
		/iPad|iPhone|iPod/.test(navigator.userAgent) ||
		(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
	);
}

/** DOM typings omit some Web Speech types; keep minimal shapes for callbacks. */
type SpeechRecResultEvent = {
	resultIndex: number;
	results: {
		readonly length: number;
		[i: number]: {readonly isFinal: boolean; readonly 0: {readonly transcript: string}};
	};
};

type SpeechRecErrorEvent = {readonly error: string};

type SpeechRecognitionCtor = new () => {
	continuous: boolean;
	interimResults: boolean;
	lang: string;
	maxAlternatives: number;
	start(): void;
	stop(): void;
	onresult: ((ev: SpeechRecResultEvent) => void) | null;
	onerror: ((ev: SpeechRecErrorEvent) => void) | null;
	onend: (() => void) | null;
};

function getSpeechRecognitionConstructor(): SpeechRecognitionCtor | null {
	if (typeof window === "undefined") return null;
	const w = window as unknown as {
		webkitSpeechRecognition?: SpeechRecognitionCtor;
		SpeechRecognition?: SpeechRecognitionCtor;
	};
	return w.webkitSpeechRecognition ?? w.SpeechRecognition ?? null;
}

type Phase = "hub" | "setup" | "recording" | "processing";
type Mode = "audio" | "video";

// function WaveformCanvas({analyser}: {analyser: AnalyserNode | null}) {
// 	const canvasRef = useRef<HTMLCanvasElement>(null);
// 	const rafRef = useRef<number>(0);

// 	useEffect(() => {
// 		const canvas = canvasRef.current;
// 		if (!canvas || !analyser) return;

// 		const resize = () => {
// 			canvas.width = canvas.offsetWidth * window.devicePixelRatio;
// 			canvas.height = canvas.offsetHeight * window.devicePixelRatio;
// 		};
// 		resize();
// 		window.addEventListener("resize", resize);

// 		const ctx = canvas.getContext("2d")!;
// 		const bufferLength = analyser.frequencyBinCount;
// 		const dataArray = new Uint8Array(bufferLength);

// 		function draw() {
// 			rafRef.current = requestAnimationFrame(draw);
// 			analyser.getByteTimeDomainData(dataArray);
// 			ctx.clearRect(0, 0, canvas.width, canvas.height);
// 			const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
// 			grad.addColorStop(0, "rgba(229,255,0,0.3)");
// 			grad.addColorStop(0.5, "#e5ff00");
// 			grad.addColorStop(1, "rgba(229,255,0,0.3)");
// 			ctx.lineWidth = 2.5 * window.devicePixelRatio;
// 			ctx.strokeStyle = grad;
// 			ctx.shadowBlur = 12;
// 			ctx.shadowColor = "#e5ff00";
// 			ctx.beginPath();
// 			const sliceWidth = canvas.width / bufferLength;
// 			let x = 0;
// 			for (let i = 0; i < bufferLength; i++) {
// 				const v = dataArray[i] / 128.0;
// 				const y = (v * canvas.height) / 2;
// 				i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
// 				x += sliceWidth;
// 			}
// 			ctx.lineTo(canvas.width, canvas.height / 2);
// 			ctx.stroke();
// 		}
// 		draw();
// 		return () => {
// 			cancelAnimationFrame(rafRef.current);
// 			window.removeEventListener("resize", resize);
// 		};
// 	}, [analyser]);

// 	return (
// 		<canvas
// 			ref={canvasRef}
// 			style={{display: "block", width: "100%", height: "100%"}}
// 		/>
// 	);
// }

function WaveformCanvas({analyser}: {analyser: AnalyserNode | null}) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const rafRef = useRef<number>(0);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || !analyser) return;

		const resize = () => {
			canvas.width = canvas.offsetWidth * window.devicePixelRatio;
			canvas.height = canvas.offsetHeight * window.devicePixelRatio;
		};
		resize();
		window.addEventListener("resize", resize);

		const ctx = canvas.getContext("2d")!;
		const bufferLength = analyser.frequencyBinCount;
		const dataArray = new Uint8Array(bufferLength);

		// Capture in local consts so TypeScript knows they are never null inside draw
		const safeCanvas = canvas;
		const safeAnalyser = analyser;

		function draw() {
			rafRef.current = requestAnimationFrame(draw);
			safeAnalyser.getByteTimeDomainData(dataArray);
			ctx.clearRect(0, 0, safeCanvas.width, safeCanvas.height);
			const grad = ctx.createLinearGradient(0, 0, safeCanvas.width, 0);
			grad.addColorStop(0, "rgba(229,255,0,0.3)");
			grad.addColorStop(0.5, "#e5ff00");
			grad.addColorStop(1, "rgba(229,255,0,0.3)");
			ctx.lineWidth = 2.5 * window.devicePixelRatio;
			ctx.strokeStyle = grad;
			ctx.shadowBlur = 12;
			ctx.shadowColor = "#e5ff00";
			ctx.beginPath();
			const sliceWidth = safeCanvas.width / bufferLength;
			let x = 0;
			for (let i = 0; i < bufferLength; i++) {
				const v = dataArray[i] / 128.0;
				const y = (v * safeCanvas.height) / 2;
				i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
				x += sliceWidth;
			}
			ctx.lineTo(safeCanvas.width, safeCanvas.height / 2);
			ctx.stroke();
		}
		draw();

		return () => {
			cancelAnimationFrame(rafRef.current);
			window.removeEventListener("resize", resize);
		};
	}, [analyser]);

	return (
		<canvas
			ref={canvasRef}
			style={{display: "block", width: "100%", height: "100%"}}
		/>
	);
}

export default function AIPracticePage() {
	const {data: session} = useSession();
	const router = useRouter();
	const {addToast} = useToast();

	const [phase, setPhase] = useState<Phase>("hub");
	const [mode, setMode] = useState<Mode>("audio");
	const [topic, setTopic] = useState("");
	const [hubTopicSuggestions, setHubTopicSuggestions] = useState<string[]>(
		() => pickRandomPracticeTopics(PRACTICE_TOPIC_POOL, 7),
	);
	const [surpriseLoading, setSurpriseLoading] = useState(false);
	const [elapsed, setElapsed] = useState(0);
	const [pastSessions, setPastSessions] = useState<
		{
			id: string;
			topic: string;
			createdAt: string;
			report?: {overallScore?: number} | null;
		}[]
	>([]);
	const [historyMeta, setHistoryMeta] = useState<{
		total: number;
		shown: number;
		cap: number;
		truncated: boolean;
	} | null>(null);

	const [displayTranscript, setDisplayTranscript] = useState("");
	const [displayInterim, setDisplayInterim] = useState("");
	const [displayFillers, setDisplayFillers] = useState<
		Record<string, number>
	>({});
	const [displayWpm, setDisplayWpm] = useState(0);

	const transcriptRef = useRef("");
	const interimRef = useRef("");
	const fillersRef = useRef<Record<string, number>>({});
	const wpmRef = useRef(0);
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const startTimeRef = useRef(0);
	const elapsedRef = useRef(0);
	const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(
		null,
	);
	const recordingActiveRef = useRef(false);
	const videoRef = useRef<HTMLVideoElement>(null);
	const streamRef = useRef<MediaStream | null>(null);
	const audioCtxRef = useRef<AudioContext | null>(null);
	const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

	useEffect(() => {
		if (session?.user?.id)
			fetch("/api/ai-sessions")
				.then((r) => r.json())
				.then((d) => {
					setPastSessions(d.data ?? []);
					if (d.history && typeof d.history.total === "number") {
						setHistoryMeta(d.history);
					} else {
						const n = Array.isArray(d.data) ? d.data.length : 0;
						setHistoryMeta({
							total: n,
							shown: n,
							cap: n,
							truncated: false,
						});
					}
				});
	}, [session?.user?.id]);

	useEffect(() => {
		if (phase === "recording" && videoRef.current && streamRef.current) {
			videoRef.current.srcObject = streamRef.current;
			videoRef.current.play().catch(() => {});
		}
	}, [phase]);

	useEffect(() => {
		if (phase !== "hub") return;
		setHubTopicSuggestions(pickRandomPracticeTopics(PRACTICE_TOPIC_POOL, 7));
	}, [phase]);

	useEffect(() => {
		elapsedRef.current = elapsed;
	}, [elapsed]);

	const cleanupAll = useCallback(() => {
		recordingActiveRef.current = false;
		if (timerRef.current) {
			clearInterval(timerRef.current);
			timerRef.current = null;
		}
		try {
			recognitionRef.current?.stop();
		} catch {}
		recognitionRef.current = null;
		streamRef.current?.getTracks().forEach((t) => t.stop());
		streamRef.current = null;
		audioCtxRef.current?.close().catch(() => {});
		audioCtxRef.current = null;
		setAnalyserNode(null);
	}, []);

	useEffect(() => () => cleanupAll(), [cleanupAll]);

	const fetchSurpriseTopic = useCallback(async () => {
		setSurpriseLoading(true);
		try {
			const res = await fetch("/api/ai-practice/suggest-topic", {
				method: "POST",
			});
			const data: {topic?: string; error?: string} = await res.json();
			if (
				res.ok &&
				typeof data.topic === "string" &&
				data.topic.trim().length >= 2
			) {
				setTopic(data.topic.trim().slice(0, 120));
				return;
			}
			if (typeof data.error === "string") {
				addToast({type: "error", message: data.error});
			}
			setTopic(randomPracticeTopic());
		} catch {
			addToast({
				type: "error",
				message: "Could not reach topic service. Using a built-in topic.",
			});
			setTopic(randomPracticeTopic());
		} finally {
			setSurpriseLoading(false);
		}
	}, [addToast]);

	async function startRecording() {
		cleanupAll();
		setElapsed(0);
		elapsedRef.current = 0;
		setDisplayTranscript("");
		setDisplayInterim("");
		setDisplayFillers({});
		setDisplayWpm(0);
		transcriptRef.current = "";
		interimRef.current = "";
		fillersRef.current = {};
		wpmRef.current = 0;

		const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
		if (!SpeechRecognitionCtor) {
			addToast({
				type: "error",
				message:
					"Live transcript needs speech recognition in your browser. Use Chrome or Edge on desktop or Android. iPhone/iPad browsers do not support this web API yet.",
			});
			return;
		}

		try {
			const stream = await navigator.mediaDevices.getUserMedia(
				mode === "video"
					? {
							audio: true,
							video: {
								width: {ideal: 1280},
								height: {ideal: 720},
								facingMode: "user",
							},
						}
					: {audio: true},
			);
			streamRef.current = stream;
			const ctx = new AudioContext();
			audioCtxRef.current = ctx;
			if (ctx.state === "suspended") await ctx.resume();
			const src = ctx.createMediaStreamSource(stream);
			const node = ctx.createAnalyser();
			node.fftSize = 2048;
			src.connect(node);
			setAnalyserNode(node);
		} catch {
			addToast({
				type: "error",
				message:
					"Microphone/camera access denied. Please allow it and try again.",
			});
			return;
		}

		const rec = new SpeechRecognitionCtor();
		// Android Chrome often ends the session after a pause; onend + restart keeps transcript flowing.
		// Apple touch WebKit is unreliable with continuous=true; phrase-at-a-time + restart matches WebKit behavior.
		rec.continuous = !isAppleTouchDevice();
		rec.interimResults = true;
		rec.lang = "en-US";
		rec.maxAlternatives = 1;

		const scheduleRecognitionRestart = () => {
			const delayMs = isAppleTouchDevice() ? 120 : 60;
			window.setTimeout(() => {
				if (!recordingActiveRef.current) return;
				const current = recognitionRef.current;
				if (!current) return;
				try {
					current.start();
				} catch {
					window.setTimeout(() => {
						if (!recordingActiveRef.current) return;
						try {
							recognitionRef.current?.start();
						} catch {
							/* already running or shutting down */
						}
					}, 150);
				}
			}, delayMs);
		};

		rec.onend = () => {
			scheduleRecognitionRestart();
		};

		rec.onresult = (e: SpeechRecResultEvent) => {
			let interim = "";
			for (let i = e.resultIndex; i < e.results.length; i++) {
				const t = e.results[i][0].transcript;
				if (e.results[i].isFinal) transcriptRef.current += t + " ";
				else interim = t;
			}
			interimRef.current = interim;
			const combined = transcriptRef.current + interim;
			const fillers = countFillers(combined);
			fillersRef.current = fillers;
			const wordCount = combined
				.trim()
				.split(/\s+/)
				.filter(Boolean).length;
			const mins = (Date.now() - startTimeRef.current) / 60000;
			const wpm = mins > 0.05 ? Math.round(wordCount / mins) : 0;
			wpmRef.current = wpm;
			setDisplayTranscript(transcriptRef.current);
			setDisplayInterim(interim);
			setDisplayFillers({...fillers});
			setDisplayWpm(wpm);
		};

		rec.onerror = (e: SpeechRecErrorEvent) => {
			if (
				e.error === "not-allowed" ||
				e.error === "service-not-allowed" ||
				e.error === "audio-capture"
			) {
				recordingActiveRef.current = false;
			}
			if (e.error !== "aborted" && e.error !== "no-speech")
				addToast({type: "error", message: `Speech error: ${e.error}`});
		};

		recognitionRef.current = rec;
		recordingActiveRef.current = true;
		rec.start();
		startTimeRef.current = Date.now();
		timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
		setPhase("recording");
	}

	const stopAndAnalyze = useCallback(async () => {
		recordingActiveRef.current = false;
		if (timerRef.current) {
			clearInterval(timerRef.current);
			timerRef.current = null;
		}
		try {
			recognitionRef.current?.stop();
		} catch {}
		await new Promise((r) => setTimeout(r, 800));
		streamRef.current?.getTracks().forEach((t) => t.stop());
		streamRef.current = null;
		audioCtxRef.current?.close().catch(() => {});
		audioCtxRef.current = null;
		setAnalyserNode(null);
		setPhase("processing");

		const fullText = (transcriptRef.current + interimRef.current).trim();
		const words = fullText.split(/\s+/).filter(Boolean);
		const durationSecs = Math.max(
			elapsedRef.current,
			Math.round((Date.now() - startTimeRef.current) / 1000),
		);
		const avgWpm =
			durationSecs > 5
				? Math.round((words.length / durationSecs) * 60)
				: wpmRef.current;

		if (durationSecs < 30) {
			addToast({
				type: "error",
				message:
					"Session must be at least 30 seconds to generate a coaching report.",
			});
			setPhase("setup");
			return;
		}

		if (words.length < 10) {
			addToast({
				type: "error",
				message:
					"Not enough spoken content yet — aim for at least ~10 words before stopping.",
			});
			setPhase("setup");
			return;
		}

		const transcriptToSend =
			fullText.length > 0
				? fullText
				: `[Audio only — session ran for ${durationSecs} seconds on topic: ${topic}]`;

		try {
			const res = await fetch("/api/ai-sessions", {
				method: "POST",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify({
					topic,
					durationSecs,
					transcriptRaw: transcriptToSend,
					wordCount: words.length,
					avgWpm,
					fillerWords: fillersRef.current,
					pauseCount: 0,
				}),
			});
			const data = await res.json();
			if (!res.ok)
				throw new Error(
					(typeof data.message === "string" && data.message) ||
						(typeof data.error === "string" && data.error) ||
						"Request failed",
				);
			router.push(`/ai-practice/${data.data.id}/report`);
		} catch (err: any) {
			addToast({type: "error", message: err.message});
			setPhase("setup");
		}
	}, [topic, router, addToast]);

	const fmt = (s: number) =>
		`${Math.floor(s / 60)
			.toString()
			.padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
	const totalFillers = Object.values(displayFillers).reduce(
		(a, b) => a + b,
		0,
	);
	const wpmStatus =
		displayWpm === 0
			? null
			: displayWpm < 110
				? "slow"
				: displayWpm > 175
					? "fast"
					: "good";
	const wpmColor =
		wpmStatus === "good"
			? "#e5ff00"
			: wpmStatus === "slow"
				? "#60a5fa"
				: wpmStatus === "fast"
					? "#f87171"
					: "rgba(255,255,255,0.4)";

	// ── HUB ─────────────────────────────────────────
	if (phase === "hub")
		return (
			<div
				className="min-h-screen px-5 py-12 pb-24 md:pb-12"
				style={{background: "#09090b", color: "#fafafa"}}
			>
				<div className="w-full max-w-5xl mx-auto">
					<div className="mb-12">
						<div
							className="pill mb-4"
							style={{
								background: "rgba(229,255,0,0.08)",
								color: "#e5ff00",
								border: "1px solid rgba(229,255,0,0.15)",
							}}
						>
							Practice studio
						</div>
						<h1 className="font-display font-800 text-5xl text-white mb-3">
							Practice. Improve.
							<br />
							Repeat.
						</h1>
						<p
							className="text-base"
							style={{color: "rgba(255,255,255,0.4)"}}
						>
							5 free completed studio runs per month (30-day reset):
							live WPM, fillers, and transcript every time, then a
							compact written insight. Pick a topic and hit record.
						</p>
					</div>

					<div className="grid md:grid-cols-3 gap-5">
						<div className="md:col-span-2">
							<div
								className="rounded-2xl p-8"
								style={{
									background: "rgba(255,255,255,0.02)",
									border: "1px solid rgba(255,255,255,0.06)",
								}}
							>
								<h2 className="font-display font-700 text-2xl text-white mb-2">
									New Session
								</h2>
								<p
									className="text-sm mb-6"
									style={{color: "rgba(255,255,255,0.4)"}}
								>
									What are you presenting about today? Pick a
									suggestion or write your own.
								</p>

								<input
									value={topic}
									onChange={(e) => setTopic(e.target.value)}
									onKeyDown={(e) =>
										e.key === "Enter" &&
										topic.trim() &&
										setPhase("setup")
									}
									placeholder="e.g. Thanking volunteers after a school play"
									className="w-full px-4 py-3 rounded-xl text-sm outline-none mb-4"
									style={{
										background: "rgba(255,255,255,0.04)",
										border: "1px solid rgba(255,255,255,0.08)",
										color: "#fafafa",
										fontFamily: "var(--font-sans)",
									}}
								/>

								<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
									<p
										className="text-xs font-semibold uppercase tracking-widest"
										style={{color: "rgba(255,255,255,0.3)"}}
									>
										Suggested topics
									</p>
									<button
										type="button"
										onClick={() =>
											setHubTopicSuggestions(
												pickRandomPracticeTopics(
													PRACTICE_TOPIC_POOL,
													7,
												),
											)
										}
										className="text-xs font-medium underline-offset-2 hover:underline"
										style={{color: "rgba(255,255,255,0.45)"}}
									>
										New picks
									</button>
								</div>
								<div className="mb-6 flex flex-wrap gap-2">
									{hubTopicSuggestions.map((s) => (
										<button
											key={s}
											type="button"
											onClick={() => setTopic(s)}
											className="max-w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors hover:border-[rgba(229,255,0,0.35)] hover:text-white"
											style={{
												background: "rgba(255,255,255,0.03)",
												border: "1px solid rgba(255,255,255,0.1)",
												color: "rgba(255,255,255,0.75)",
											}}
										>
											<span className="line-clamp-2">{s}</span>
										</button>
									))}
									<button
										type="button"
										onClick={() => void fetchSurpriseTopic()}
										disabled={surpriseLoading}
										className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors hover:border-[rgba(229,255,0,0.35)] disabled:opacity-50"
										style={{
											background: "rgba(229,255,0,0.08)",
											border: "1px solid rgba(229,255,0,0.2)",
											color: "#e5ff00",
										}}
									>
										<Sparkles className="size-3.5 shrink-0" />
										{surpriseLoading ? "Thinking…" : "Surprise me"}
									</button>
								</div>

								<p
									className="text-xs font-semibold mb-3 uppercase tracking-widest"
									style={{color: "rgba(255,255,255,0.3)"}}
								>
									Recording mode
								</p>
								<div className="grid grid-cols-2 gap-3 mb-6">
									{(
										[
											{
												id: "audio" as Mode,
												icon: Mic,
												title: "Audio Only",
												desc: "Microphone recording. Lighter, faster.",
											},
											{
												id: "video" as Mode,
												icon: Video,
												title: "Audio + Video",
												desc: "Camera + mic. See yourself present.",
											},
										] as const
									).map((m) => (
										<button
											key={m.id}
											onClick={() => setMode(m.id)}
											className="p-4 rounded-xl text-left transition-all"
											style={{
												background:
													mode === m.id
														? "rgba(229,255,0,0.06)"
														: "rgba(255,255,255,0.02)",
												border: `1px solid ${mode === m.id ? "rgba(229,255,0,0.3)" : "rgba(255,255,255,0.06)"}`,
											}}
										>
											<div className="flex items-center gap-2 mb-1.5">
												<m.icon
													className="w-4 h-4"
													style={{
														color:
															mode === m.id
																? "#e5ff00"
																: "rgba(255,255,255,0.4)",
													}}
												/>
												<span
													className="text-sm font-semibold"
													style={{
														color:
															mode === m.id
																? "#e5ff00"
																: "rgba(255,255,255,0.7)",
													}}
												>
													{m.title}
												</span>
											</div>
											<p
												className="text-xs"
												style={{
													color: "rgba(255,255,255,0.35)",
												}}
											>
												{m.desc}
											</p>
										</button>
									))}
								</div>

								<button
									onClick={() =>
										topic.trim() && setPhase("setup")
									}
									disabled={!topic.trim()}
									className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed"
									style={{
										background: "#e5ff00",
										color: "#09090b",
									}}
								>
									<Play className="w-4 h-4" /> Continue to
									Studio
								</button>

								{!session?.user && (
									<p
										className="text-center text-xs mt-4"
										style={{color: "rgba(255,255,255,0.3)"}}
									>
										<Link
											href="/login"
											className="underline hover:text-white"
										>
											Sign in
										</Link>{" "}
										to save your sessions
									</p>
								)}
							</div>
						</div>

						<div className="space-y-4">
							<div
								className="rounded-2xl p-5"
								style={{
									background: "rgba(255,255,255,0.02)",
									border: "1px solid rgba(255,255,255,0.06)",
								}}
							>
								<div className="flex items-center gap-2 mb-4">
									<History
										className="w-4 h-4"
										style={{color: "rgba(255,255,255,0.4)"}}
									/>
									<p
										className="text-sm font-semibold"
										style={{color: "rgba(255,255,255,0.5)"}}
									>
										Recent sessions
									</p>
									{historyMeta?.truncated ? (
										<p
											className="text-[11px] mt-1 leading-snug"
											style={{color: "rgba(255,255,255,0.28)"}}
										>
											Showing {historyMeta.shown} of {historyMeta.total}{" "}
											in the hub.{" "}
											<Link
												href="/pricing"
												className="underline decoration-[#e5ff00]/50 text-[#e5ff00]/90"
											>
												Pro
											</Link>{" "}
											loads more history here.
										</p>
									) : null}
									{(session?.user?.subscriptionTier === "PRO" ||
										session?.user?.subscriptionTier === "COACH") &&
									pastSessions.length >= 2 ? (
										<Link
											href="/ai-practice/compare"
											className="mt-2 inline-block text-[11px] font-semibold text-[#e5ff00] hover:underline"
										>
											Compare two takes →
										</Link>
									) : null}
								</div>
								{pastSessions.length === 0 ? (
									<p
										className="text-xs text-center py-4"
										style={{
											color: "rgba(255,255,255,0.25)",
										}}
									>
										No sessions yet. Start your first one!
									</p>
								) : (
									<div className="space-y-1">
										{pastSessions.map((s) => (
												<Link
													key={s.id}
													href={`/ai-practice/${s.id}/report`}
												>
													<div className="p-3 rounded-xl cursor-pointer transition-all hover:bg-white/5">
														<div className="flex items-center justify-between mb-0.5">
															<p className="text-xs font-medium text-white truncate max-w-[120px]">
																{s.topic}
															</p>
															{s.report && (
																<span
																	className="text-xs font-bold"
																	style={{
																		color: "#e5ff00",
																	}}
																>
																	{s.report.overallScore?.toFixed(
																		0,
																	)}
																</span>
															)}
														</div>
														<p
															className="text-xs"
															style={{
																color: "rgba(255,255,255,0.25)",
															}}
														>
															{new Date(
																s.createdAt,
															).toLocaleDateString()}
														</p>
													</div>
												</Link>
										))}
									</div>
								)}
							</div>

							<div
								className="rounded-2xl p-5"
								style={{
									background: "rgba(229,255,0,0.03)",
									border: "1px solid rgba(229,255,0,0.08)",
								}}
							>
								<p
									className="text-xs font-semibold mb-3"
									style={{color: "#e5ff00"}}
								>
									💡 Quick tips
								</p>
								{[
									"Aim for 130–160 words/minute",
									"Pause instead of saying 'um'",
									"Look at the camera, not the screen",
								].map((t) => (
									<p
										key={t}
										className="text-xs mb-1.5"
										style={{
											color: "rgba(255,255,255,0.35)",
										}}
									>
										· {t}
									</p>
								))}
							</div>
						</div>
					</div>
				</div>
			</div>
		);

	// ── SETUP ────────────────────────────────────────
	if (phase === "setup")
		return (
			<div
				className="min-h-screen flex items-center justify-center px-5"
				style={{background: "#09090b"}}
			>
				<div className="w-full max-w-md text-center">
					<div
						className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
						style={{
							background: "rgba(229,255,0,0.08)",
							border: "1px solid rgba(229,255,0,0.2)",
						}}
					>
						{mode === "video" ? (
							<Video
								className="w-8 h-8"
								style={{color: "#e5ff00"}}
							/>
						) : (
							<Mic
								className="w-8 h-8"
								style={{color: "#e5ff00"}}
							/>
						)}
					</div>
					<h2 className="font-display font-700 text-3xl text-white mb-2">
						Ready to record?
					</h2>
					<p
						className="text-sm mb-1 font-semibold"
						style={{color: "#e5ff00"}}
					>
						{topic}
					</p>
					<p
						className="text-sm mb-8"
						style={{color: "rgba(255,255,255,0.4)"}}
					>
						{mode === "video"
							? "Camera + microphone access will be requested."
							: "Microphone access will be requested."}{" "}
						Speak naturally.
					</p>
					<div className="flex gap-3 justify-center">
						<button
							onClick={() => setPhase("hub")}
							className="px-5 py-2.5 rounded-xl text-sm font-medium"
							style={{
								background: "rgba(255,255,255,0.06)",
								color: "rgba(255,255,255,0.6)",
								border: "1px solid rgba(255,255,255,0.08)",
							}}
						>
							← Back
						</button>
						<button
							onClick={startRecording}
							className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all"
							style={{background: "#e5ff00", color: "#09090b"}}
						>
							<Mic className="w-4 h-4" /> Start Recording
						</button>
					</div>
					<p
						className="mt-5 text-xs"
						style={{color: "rgba(255,255,255,0.2)"}}
					>
						Works best in Chrome or Edge
					</p>
				</div>
			</div>
		);

	// ── RECORDING — stage + sidebar; stacked on small screens ──
	if (phase === "recording")
		return (
			<div
				className="fixed inset-0 z-50 flex min-h-0 flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
				style={{background: "#06060a"}}
			>
				{/* TOP BAR */}
				<div
					className="z-20 flex min-w-0 flex-shrink-0 flex-col"
					style={{
						background: "rgba(6,6,10,0.95)",
						borderBottom: "1px solid rgba(255,255,255,0.07)",
					}}
				>
					<div className="flex min-w-0 items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
						<div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
							<div
								className="flex items-center gap-1.5 rounded-full px-2 py-1.5 sm:gap-2 sm:px-3"
								style={{
									background: "rgba(239,68,68,0.15)",
									border: "1px solid rgba(239,68,68,0.35)",
								}}
							>
								<div
									className="h-2 w-2 shrink-0 rounded-full animate-recording"
									style={{background: "#ef4444"}}
								/>
								<span
									className="text-[11px] font-bold sm:text-xs"
									style={{color: "#ef4444"}}
								>
									REC
								</span>
							</div>
							<span className="font-display font-700 text-lg text-white tabular-nums sm:text-xl">
								{fmt(elapsed)}
							</span>
						</div>

						<p
							className="mx-2 hidden min-w-0 flex-1 truncate text-center text-sm font-medium md:block"
							style={{color: "rgba(255,255,255,0.5)"}}
						>
							{topic}
						</p>

						<button
							type="button"
							onClick={stopAndAnalyze}
							className="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all hover:opacity-90 sm:gap-2 sm:px-4 sm:text-sm"
							style={{background: "#e5ff00", color: "#09090b"}}
						>
							<Square className="h-3 w-3 shrink-0 fill-current sm:h-3.5 sm:w-3.5" />
							<span className="hidden sm:inline">Stop & Analyze</span>
							<span className="sm:hidden">Stop</span>
						</button>
					</div>
					<p
						className="truncate px-3 pb-2.5 text-xs font-medium md:hidden"
						style={{color: "rgba(255,255,255,0.45)"}}
					>
						{topic}
					</p>
				</div>

				{/* MAIN: video/audio stage, then metrics + transcript (column on mobile) */}
				<div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
					{/* LEFT — video or audio visualizer */}
					<div
						className="relative h-[min(42dvh,320px)] min-h-[200px] shrink-0 bg-black md:h-auto md:min-h-0 md:flex-1"
					>
						{mode === "video" ? (
							<video
								ref={videoRef}
								autoPlay
								muted
								playsInline
								style={{
									width: "100%",
									height: "100%",
									objectFit: "cover",
									transform: "scaleX(-1)",
								}}
							/>
						) : (
							<div
								className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-4 sm:gap-6"
								style={{background: "#06060a"}}
							>
								<div
									className="flex max-w-full items-center gap-2 rounded-full px-3 py-2 sm:px-4"
									style={{
										background: "rgba(239,68,68,0.12)",
										border: "1px solid rgba(239,68,68,0.25)",
									}}
								>
									<Mic
										className="h-4 w-4 shrink-0"
										style={{color: "#ef4444"}}
									/>
									<span
										className="text-xs font-semibold sm:text-sm"
										style={{color: "#ef4444"}}
									>
										Microphone active
									</span>
								</div>
								<div className="h-16 w-full max-w-[min(100%,500px)] px-2 sm:h-20">
									<WaveformCanvas analyser={analyserNode} />
								</div>
								<p
									className="text-xs"
									style={{color: "rgba(255,255,255,0.2)"}}
								>
									Audio only mode
								</p>
							</div>
						)}

						{/* Waveform strip at bottom of video */}
						{mode === "video" && (
							<div
								className="absolute bottom-0 left-0 right-0 px-3 py-3 sm:px-6 sm:py-4"
								style={{
									background:
										"linear-gradient(to top, rgba(6,6,10,0.85) 0%, transparent 100%)",
								}}
							>
								<div className="h-10 sm:h-12">
									<WaveformCanvas analyser={analyserNode} />
								</div>
							</div>
						)}
					</div>

					{/* METRICS + TRANSCRIPT — full width under stage on mobile */}
					<div
						className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-t border-white/10 md:w-[300px] md:max-w-[300px] md:flex-none md:border-l md:border-t-0"
						style={{
							background: "rgba(8,8,12,0.98)",
						}}
					>
						{/* Metrics */}
						<div
							className="flex-shrink-0 p-4 space-y-3"
							style={{
								borderBottom:
									"1px solid rgba(255,255,255,0.06)",
							}}
						>
							<p
								className="text-xs font-semibold uppercase tracking-widest"
								style={{color: "rgba(255,255,255,0.25)"}}
							>
								Live Metrics
							</p>

							{/* WPM */}
							<div
								className="flex items-center justify-between p-3 rounded-xl"
								style={{
									background: "rgba(255,255,255,0.04)",
									border: "1px solid rgba(255,255,255,0.06)",
								}}
							>
								<span
									className="text-xs"
									style={{color: "rgba(255,255,255,0.5)"}}
								>
									Words / min
								</span>
								<div className="flex items-center gap-2">
									<span
										className="font-display font-700 text-lg"
										style={{color: wpmColor}}
									>
										{displayWpm > 0 ? displayWpm : "—"}
									</span>
									{wpmStatus && (
										<span
											className="text-xs px-2 py-0.5 rounded-full font-semibold"
											style={{
												background:
													wpmStatus === "good"
														? "rgba(229,255,0,0.1)"
														: wpmStatus === "slow"
															? "rgba(96,165,250,0.1)"
															: "rgba(239,68,68,0.1)",
												color: wpmColor,
											}}
										>
											{wpmStatus === "good"
												? "✓ Good"
												: wpmStatus === "slow"
													? "Too slow"
													: "Too fast"}
										</span>
									)}
								</div>
							</div>

							{/* Words + Fillers */}
							<div className="grid grid-cols-2 gap-2">
								<div
									className="p-3 rounded-xl text-center"
									style={{
										background: "rgba(255,255,255,0.04)",
										border: "1px solid rgba(255,255,255,0.06)",
									}}
								>
									<p className="font-display font-700 text-xl text-white">
										{
											(displayTranscript + displayInterim)
												.trim()
												.split(/\s+/)
												.filter(Boolean).length
										}
									</p>
									<p
										className="text-xs mt-0.5"
										style={{color: "rgba(255,255,255,0.3)"}}
									>
										Words
									</p>
								</div>
								<div
									className="p-3 rounded-xl text-center"
									style={{
										background:
											totalFillers > 0
												? "rgba(255,107,53,0.08)"
												: "rgba(255,255,255,0.04)",
										border: `1px solid ${totalFillers > 0 ? "rgba(255,107,53,0.2)" : "rgba(255,255,255,0.06)"}`,
									}}
								>
									<p
										className="font-display font-700 text-xl"
										style={{
											color:
												totalFillers > 0
													? "#ff6b35"
													: "white",
										}}
									>
										{totalFillers}
									</p>
									<p
										className="text-xs mt-0.5"
										style={{color: "rgba(255,255,255,0.3)"}}
									>
										Fillers
									</p>
								</div>
							</div>

							{/* Filler pills */}
							{Object.keys(displayFillers).length > 0 && (
								<div className="flex flex-wrap gap-1.5">
									{Object.entries(displayFillers).map(
										([word, count]) => (
											<span
												key={word}
												className="text-xs px-2 py-0.5 rounded-full font-semibold"
												style={{
													background:
														"rgba(255,107,53,0.15)",
													color: "#ff6b35",
													border: "1px solid rgba(255,107,53,0.25)",
												}}
											>
												&ldquo;{word}&rdquo; ×{count}
											</span>
										),
									)}
								</div>
							)}
						</div>

						{/* Live transcript */}
						<div className="flex-1 flex flex-col overflow-hidden p-4">
							<p
								className="text-xs font-semibold uppercase tracking-widest mb-3 flex-shrink-0"
								style={{color: "rgba(255,255,255,0.25)"}}
							>
								Live Transcript
							</p>
							<div
								className="flex-1 overflow-y-auto rounded-xl p-3"
								style={{
									background: "rgba(255,255,255,0.02)",
									border: "1px solid rgba(255,255,255,0.05)",
								}}
							>
								{displayTranscript || displayInterim ? (
									<p
										className="text-sm leading-relaxed"
										style={{fontFamily: "var(--font-sans)"}}
									>
										{displayTranscript
											.split(" ")
											.map((word, i) => {
												const clean = word
													.toLowerCase()
													.replace(/[^a-z\s]/g, "");
												const isF = FILLER_WORDS.some(
													(fw) =>
														clean === fw ||
														clean.includes(fw),
												);
												return (
													<span
														key={i}
														style={
															isF
																? {
																		background:
																			"rgba(255,107,53,0.25)",
																		color: "#ff6b35",
																		borderRadius:
																			"3px",
																		padding:
																			"0 2px",
																	}
																: {
																		color: "rgba(255,255,255,0.75)",
																	}
														}
													>
														{word}{" "}
													</span>
												);
											})}
										<span
											style={{
												color: "rgba(255,255,255,0.4)",
											}}
										>
											{displayInterim}
										</span>
										<span
											className="inline-block w-0.5 h-4 ml-0.5 align-middle animate-recording"
											style={{background: "#e5ff00"}}
										/>
									</p>
								) : (
									<p
										className="text-sm italic"
										style={{color: "rgba(255,255,255,0.2)"}}
									>
										Listening… start speaking when ready.
									</p>
								)}
							</div>
						</div>
					</div>
				</div>
			</div>
		);

	// ── PROCESSING ───────────────────────────────────
	return (
		<div
			className="min-h-screen flex items-center justify-center px-5"
			style={{background: "#09090b"}}
		>
			<div className="text-center">
				<div className="relative w-20 h-20 mx-auto mb-8">
					<div
						className="absolute inset-0 rounded-full animate-spin-slow"
						style={{
							border: "2px solid transparent",
							borderTopColor: "#e5ff00",
							borderRightColor: "rgba(229,255,0,0.3)",
						}}
					/>
					<div
						className="absolute inset-3 rounded-full flex items-center justify-center"
						style={{background: "rgba(229,255,0,0.05)"}}
					>
						<Brain className="w-7 h-7" style={{color: "#e5ff00"}} />
					</div>
				</div>
				<h2 className="font-display font-700 text-3xl text-white mb-3">
					Analyzing your session
				</h2>
				<p className="text-sm" style={{color: "rgba(255,255,255,0.4)"}}>
					Claude is reviewing your transcript and building your
					coaching report.
				</p>
				<p
					className="text-xs mt-2"
					style={{color: "rgba(255,255,255,0.25)"}}
				>
					Usually takes 20–40 seconds
				</p>
				<div className="flex justify-center gap-1.5 mt-8">
					{[0, 1, 2, 3, 4].map((i) => (
						<div
							key={i}
							className="w-1.5 h-1.5 rounded-full wave-bar"
							style={{
								background: "#e5ff00",
								animationDelay: `${i * 0.15}s`,
								animationDuration: "1s",
							}}
						/>
					))}
				</div>
			</div>
		</div>
	);
}