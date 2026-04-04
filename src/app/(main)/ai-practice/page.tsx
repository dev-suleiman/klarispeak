"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Brain, Mic, MicOff, Video, VideoOff, Play, Square,
  ArrowRight, Clock, Zap, AlertCircle, ChevronRight, BarChart3, History
} from "lucide-react";
import { useToast } from "@/components/ui/toast";

const FILLER_WORDS = ["um", "uh", "like", "you know", "basically", "literally", "actually", "right", "so"];

function countFillers(text: string): Record<string, number> {
  const lower = text.toLowerCase();
  const counts: Record<string, number> = {};
  for (const w of FILLER_WORDS) {
    const m = lower.match(new RegExp(`\\b${w}\\b`, "g"));
    if (m?.length) counts[w] = m.length;
  }
  return counts;
}

type Phase = "hub" | "setup" | "recording" | "processing";
type Mode = "audio" | "video";

// ── Waveform visualizer ──────────────────────────
function WaveformVisualizer({ active, analyser }: { active: boolean; analyser: AnalyserNode | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active || !analyser) return;
    const ctx = canvas.getContext("2d")!;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    function draw() {
      rafRef.current = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
      gradient.addColorStop(0, "rgba(229,255,0,0.2)");
      gradient.addColorStop(0.5, "#e5ff00");
      gradient.addColorStop(1, "rgba(229,255,0,0.2)");

      ctx.lineWidth = 2;
      ctx.strokeStyle = gradient;
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#e5ff00";
      ctx.beginPath();

      const sliceWidth = canvas.width / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    }
    draw();
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [active, analyser]);

  if (!active) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="flex items-end gap-1 h-16">
          {Array.from({ length: 40 }).map((_, i) => (
            <div key={i} className="w-1 rounded-full wave-bar"
              style={{
                background: "rgba(229,255,0,0.15)",
                height: `${20 + Math.abs(Math.sin(i * 0.5)) * 60}%`,
                animationDuration: `${0.7 + (i % 5) * 0.15}s`,
                animationDelay: `${(i % 7) * 0.08}s`,
              }} />
          ))}
        </div>
      </div>
    );
  }

  return <canvas ref={canvasRef} className="w-full h-full" style={{ imageRendering: "crisp-edges" }} />;
}

// ── Main component ───────────────────────────────
export default function AIPracticePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { addToast } = useToast();

  const [phase, setPhase] = useState<Phase>("hub");
  const [mode, setMode] = useState<Mode>("audio");
  const [topic, setTopic] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [fillerCounts, setFillerCounts] = useState<Record<string, number>>({});
  const [wpm, setWpm] = useState(0);
  const [pastSessions, setPastSessions] = useState<any[]>([]);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const startTimeRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (session?.user?.id) {
      fetch("/api/ai-sessions").then(r => r.json()).then(d => setPastSessions(d.data ?? []));
    }
  }, [session?.user?.id]);

  // Attach video stream to element
  useEffect(() => {
    if (videoRef.current && videoStream) videoRef.current.srcObject = videoStream;
  }, [videoStream]);

  async function startRecording() {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) {
      addToast({ type: "error", message: "Speech recognition needs Chrome or Edge." });
      return;
    }

    // Get media
    try {
      const constraints = mode === "video"
        ? { audio: true, video: { width: { ideal: 1280 }, height: { ideal: 720 } } }
        : { audio: true };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (mode === "video") setVideoStream(stream);

      // Audio analyser
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 2048;
      source.connect(analyserNode);
      setAnalyser(analyserNode);
    } catch {
      addToast({ type: "error", message: "Microphone access denied. Please allow it in your browser." });
      return;
    }

    // Speech recognition
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    let finalTranscript = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalTranscript += t + " ";
        else interim = t;
      }
      setTranscript(finalTranscript);
      setInterimText(interim);
      setFillerCounts(countFillers(finalTranscript + interim));
      const words = (finalTranscript + interim).trim().split(/\s+/).filter(Boolean).length;
      const mins = (Date.now() - startTimeRef.current) / 60000;
      setWpm(mins > 0.05 ? Math.round(words / mins) : 0);
    };

    rec.start();
    recognitionRef.current = rec;
    startTimeRef.current = Date.now();
    setPhase("recording");
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
  }

  const stopAndAnalyze = useCallback(async () => {
    recognitionRef.current?.stop();
    clearInterval(timerRef.current);
    videoStream?.getTracks().forEach(t => t.stop());
    audioCtxRef.current?.close();
    setVideoStream(null);
    setAnalyser(null);
    setPhase("processing");

    const fullText = transcript + interimText;
    const words = fullText.trim().split(/\s+/).filter(Boolean);
    const durationSecs = Math.round((Date.now() - startTimeRef.current) / 1000);
    const avgWpm = durationSecs > 0 ? Math.round((words.length / durationSecs) * 60) : 0;

    if (words.length < 15) {
      addToast({ type: "error", message: "Too short — speak for at least 30 seconds." });
      setPhase("setup");
      return;
    }

    try {
      const res = await fetch("/api/ai-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic, durationSecs, transcriptRaw: fullText,
          wordCount: words.length, avgWpm,
          fillerWords: fillerCounts, pauseCount: 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/ai-practice/${data.data.id}/report`);
    } catch (err: any) {
      addToast({ type: "error", message: err.message });
      setPhase("setup");
    }
  }, [transcript, interimText, fillerCounts, topic, router, addToast, videoStream]);

  const fmt = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
  const totalFillers = Object.values(fillerCounts).reduce((a, b) => a + b, 0);
  const wpmStatus = wpm === 0 ? null : wpm < 110 ? "slow" : wpm > 175 ? "fast" : "good";

  // ── HUB ───────────────────────────────────────
  if (phase === "hub") return (
    <div className="min-h-screen px-5 py-12 pb-24 md:pb-12" style={{ color: "#fafafa" }}>
      <div className="w-full max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <div className="pill mb-4" style={{ background: "rgba(229,255,0,0.08)", color: "#e5ff00", border: "1px solid rgba(229,255,0,0.15)" }}>
            AI Coaching Studio
          </div>
          <h1 className="font-display font-800 text-5xl text-white mb-3">Practice. Improve.<br />Repeat.</h1>
          <p className="text-base" style={{ color: "rgba(255,255,255,0.4)" }}>5 free sessions every month. Pick a topic. Hit record. Get coached.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {/* Start card */}
          <div className="md:col-span-2">
            <div className="rounded-2xl p-8" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <h2 className="font-display font-700 text-2xl text-white mb-2">New Session</h2>
              <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.4)" }}>What are you presenting about today?</p>

              <input
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Pitch for Series A funding"
                className="w-full px-4 py-3 rounded-xl text-sm text-white outline-none mb-5 focus:ring-2"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  fontFamily: "var(--font-sans)",
                  "--tw-ring-color": "#e5ff00",
                } as any}
                onKeyDown={e => e.key === "Enter" && topic.trim() && setPhase("setup")}
              />

              {/* Mode selector */}
              <p className="text-xs font-semibold mb-3 uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.3)" }}>Recording mode</p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {([
                  { id: "audio" as Mode, icon: Mic, title: "Audio Only", desc: "Microphone recording. Lighter, faster." },
                  { id: "video" as Mode, icon: Video, title: "Audio + Video", desc: "Camera + mic. Full immersion." },
                ] as const).map(m => (
                  <button key={m.id} onClick={() => setMode(m.id)}
                    className="p-4 rounded-xl text-left transition-all"
                    style={{
                      background: mode === m.id ? "rgba(229,255,0,0.06)" : "rgba(255,255,255,0.02)",
                      border: mode === m.id ? "1px solid rgba(229,255,0,0.3)" : "1px solid rgba(255,255,255,0.06)",
                    }}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <m.icon className="w-4 h-4" style={{ color: mode === m.id ? "#e5ff00" : "rgba(255,255,255,0.4)" }} />
                      <span className="text-sm font-semibold" style={{ color: mode === m.id ? "#e5ff00" : "rgba(255,255,255,0.7)" }}>{m.title}</span>
                    </div>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>{m.desc}</p>
                  </button>
                ))}
              </div>

              <button
                onClick={() => topic.trim() && setPhase("setup")}
                disabled={!topic.trim()}
                className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: "#e5ff00", color: "#09090b" }}>
                <Play className="w-4 h-4" /> Continue to Studio
              </button>

              {!session?.user && (
                <p className="text-center text-xs mt-4" style={{ color: "rgba(255,255,255,0.3)" }}>
                  <Link href="/login" className="underline hover:text-white">Sign in</Link> to save your sessions
                </p>
              )}
            </div>
          </div>

          {/* Past sessions sidebar */}
          <div className="space-y-4">
            <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex items-center gap-2 mb-4">
                <History className="w-4 h-4" style={{ color: "rgba(255,255,255,0.4)" }} />
                <p className="text-sm font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>Recent sessions</p>
              </div>
              {pastSessions.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>No sessions yet. Start your first one!</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {pastSessions.slice(0, 5).map((s: any) => (
                    <Link key={s.id} href={`/ai-practice/${s.id}/report`}>
                      <div className="p-3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer">
                        <div className="flex items-center justify-between mb-0.5">
                          <p className="text-xs font-medium text-white truncate max-w-[120px]">{s.topic}</p>
                          {s.report && (
                            <span className="text-xs font-bold" style={{ color: "#e5ff00" }}>
                              {s.report.overallScore?.toFixed(0)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
                          {new Date(s.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Tips */}
            <div className="rounded-2xl p-5" style={{ background: "rgba(229,255,0,0.03)", border: "1px solid rgba(229,255,0,0.08)" }}>
              <p className="text-xs font-semibold mb-3" style={{ color: "#e5ff00" }}>💡 Quick tips</p>
              {["Aim for 130–160 words/minute", "Pause instead of saying 'um'", "Look at the camera, not the screen"].map(t => (
                <p key={t} className="text-xs mb-1.5" style={{ color: "rgba(255,255,255,0.35)" }}>· {t}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ── SETUP ─────────────────────────────────────
  if (phase === "setup") return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="w-full max-w-md text-center">
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
          style={{ background: "rgba(229,255,0,0.08)", border: "1px solid rgba(229,255,0,0.2)" }}>
          {mode === "video" ? <Video className="w-8 h-8" style={{ color: "#e5ff00" }} /> : <Mic className="w-8 h-8" style={{ color: "#e5ff00" }} />}
        </div>
        <h2 className="font-display font-700 text-3xl text-white mb-2">Ready to record?</h2>
        <p className="text-sm mb-1" style={{ color: "#e5ff00" }}>{topic}</p>
        <p className="text-sm mb-8" style={{ color: "rgba(255,255,255,0.4)" }}>
          {mode === "video" ? "Camera + microphone access will be requested." : "Microphone access will be requested."} Speak naturally.
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => setPhase("hub")} className="px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.08)" }}>
            ← Back
          </button>
          <button onClick={startRecording}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all"
            style={{ background: "#e5ff00", color: "#09090b" }}>
            <Mic className="w-4 h-4" /> Start Recording
          </button>
        </div>
        <p className="mt-5 text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>Works best in Chrome or Edge</p>
      </div>
    </div>
  );

  // ── RECORDING — IMMERSIVE FULLSCREEN ─────────
  if (phase === "recording") return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#06060a" }}>
      {/* Grid overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-20" style={{
        backgroundImage: "linear-gradient(rgba(229,255,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(229,255,0,0.05) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }} />

      {/* Video feed (if enabled) */}
      {mode === "video" && videoStream && (
        <div className="absolute inset-0">
          <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover opacity-25" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(6,6,10,0.6), rgba(6,6,10,0.85))" }} />
        </div>
      )}

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4"
        style={{ borderBottom: "1px solid rgba(229,255,0,0.1)" }}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
            style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)" }}>
            <div className="w-2 h-2 rounded-full animate-recording" style={{ background: "#ef4444" }} />
            <span className="text-xs font-bold" style={{ color: "#ef4444" }}>REC</span>
          </div>
          <span className="font-display font-700 text-2xl text-white">{fmt(elapsed)}</span>
        </div>

        <div className="flex-1 text-center hidden sm:block">
          <p className="text-sm font-medium truncate max-w-xs mx-auto" style={{ color: "rgba(255,255,255,0.5)" }}>{topic}</p>
        </div>

        {/* Live metrics */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{
              background: wpmStatus === "good" ? "rgba(229,255,0,0.1)" : wpmStatus === "slow" ? "rgba(59,130,246,0.1)" : wpmStatus === "fast" ? "rgba(239,68,68,0.1)" : "rgba(255,255,255,0.05)",
              border: `1px solid ${wpmStatus === "good" ? "rgba(229,255,0,0.25)" : wpmStatus === "slow" ? "rgba(59,130,246,0.25)" : wpmStatus === "fast" ? "rgba(239,68,68,0.25)" : "rgba(255,255,255,0.08)"}`,
            }}>
            <span className="text-xs font-bold" style={{ color: wpmStatus === "good" ? "#e5ff00" : wpmStatus === "slow" ? "#60a5fa" : wpmStatus === "fast" ? "#f87171" : "rgba(255,255,255,0.4)" }}>
              {wpm > 0 ? `${wpm} WPM` : "-- WPM"}
            </span>
          </div>
          {totalFillers > 0 && (
            <div className="px-3 py-1.5 rounded-lg" style={{ background: "rgba(255,107,53,0.1)", border: "1px solid rgba(255,107,53,0.25)" }}>
              <span className="text-xs font-bold" style={{ color: "#ff6b35" }}>{totalFillers} filler{totalFillers > 1 ? "s" : ""}</span>
            </div>
          )}
          <button onClick={stopAndAnalyze}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:opacity-90"
            style={{ background: "#e5ff00", color: "#09090b" }}>
            <Square className="w-3.5 h-3.5 fill-current" /> Stop & Analyze
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex-1 flex flex-col px-6 py-6 overflow-hidden">
        {/* Waveform */}
        <div className="flex-1 flex items-center justify-center mb-6" style={{ minHeight: 0 }}>
          <div className="w-full max-w-2xl h-32">
            <WaveformVisualizer active={true} analyser={analyser} />
          </div>
        </div>

        {/* Live transcript */}
        <div className="w-full max-w-3xl mx-auto">
          <div className="rounded-2xl p-5 overflow-y-auto" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", maxHeight: "30vh" }}>
            <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.5)", fontFamily: "var(--font-sans)" }}>
              {transcript.split(" ").map((word, i) => {
                const isF = FILLER_WORDS.includes(word.toLowerCase().replace(/[^a-z]/g, ""));
                return (
                  <span key={i} className={isF ? "px-0.5 rounded" : ""} style={isF ? { background: "rgba(255,107,53,0.25)", color: "#ff6b35" } : { color: "rgba(255,255,255,0.65)" }}>
                    {word}{" "}
                  </span>
                );
              })}
              <span style={{ color: "rgba(255,255,255,0.4)" }}>{interimText}</span>
              <span className="inline-block w-0.5 h-4 ml-0.5 animate-recording align-middle" style={{ background: "#e5ff00" }} />
            </p>
            {!transcript && !interimText && (
              <p className="text-sm italic" style={{ color: "rgba(255,255,255,0.2)" }}>Listening... start speaking when ready.</p>
            )}
          </div>

          {/* Filler breakdown */}
          {Object.keys(fillerCounts).length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {Object.entries(fillerCounts).map(([word, count]) => (
                <span key={word} className="text-xs px-2.5 py-1 rounded-full font-semibold"
                  style={{ background: "rgba(255,107,53,0.12)", color: "#ff6b35", border: "1px solid rgba(255,107,53,0.2)" }}>
                  &ldquo;{word}&rdquo; ×{count}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom stats bar */}
      <div className="relative z-10 grid grid-cols-3 divide-x px-0"
        style={{ borderTop: "1px solid rgba(255,255,255,0.06)", divideColor: "rgba(255,255,255,0.06)" }}>
        {[
          { label: "Words spoken", value: (transcript + interimText).trim().split(/\s+/).filter(Boolean).length.toString() },
          { label: "WPM status", value: wpmStatus === "good" ? "✓ Perfect" : wpmStatus === "slow" ? "Too slow" : wpmStatus === "fast" ? "Too fast" : "Warming up" },
          { label: "Filler words", value: totalFillers.toString() },
        ].map((m, i) => (
          <div key={m.label} className="py-3 text-center" style={{ borderRight: i < 2 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
            <p className="font-display font-700 text-xl text-white">{m.value}</p>
            <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>{m.label}</p>
          </div>
        ))}
      </div>
    </div>
  );

  // ── PROCESSING ─────────────────────────────────
  return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="text-center">
        <div className="relative w-20 h-20 mx-auto mb-8">
          <div className="absolute inset-0 rounded-full animate-spin-slow" style={{ border: "2px solid transparent", borderTopColor: "#e5ff00", borderRightColor: "rgba(229,255,0,0.3)" }} />
          <div className="absolute inset-3 rounded-full flex items-center justify-center" style={{ background: "rgba(229,255,0,0.05)" }}>
            <Brain className="w-7 h-7" style={{ color: "#e5ff00" }} />
          </div>
        </div>
        <h2 className="font-display font-700 text-3xl text-white mb-3">Analyzing your session</h2>
        <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>Claude is reviewing your transcript and building your coaching report.</p>
        <p className="text-xs mt-2" style={{ color: "rgba(255,255,255,0.25)" }}>Usually takes 20–40 seconds</p>
        <div className="flex justify-center gap-1.5 mt-8">
          {[0, 1, 2, 3, 4].map(i => (
            <div key={i} className="w-1.5 h-1.5 rounded-full wave-bar"
              style={{ background: "#e5ff00", animationDelay: `${i * 0.15}s`, animationDuration: "1s" }} />
          ))}
        </div>
      </div>
    </div>
  );
}
