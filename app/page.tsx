"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Snowfall from "@/components/Snowfall";
import Confetti from "@/components/Confetti";
import SantaScene, { Gift } from "@/components/SantaScene";
import { pickWinners } from "@/lib/random";
import type { DrawRecord, Participant } from "@/lib/participants";
import { Settings, useLuckyDrawStore } from "@/lib/store";

type Phase = "idle" | "rummage" | "pull" | "revealed";

/* ---------- tiny Web Audio sound effects (no files needed) ---------- */
let audioCtx: AudioContext | null = null;
function beep(freq: number, dur = 0.05, vol = 0.05, type: OscillatorType = "triangle", when = 0) {
  try {
    audioCtx ??= new AudioContext();
    const t = audioCtx.currentTime + when;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio not available */ }
}
const jingle = () => { beep(2200 + Math.random() * 900, 0.09, 0.025, "sine"); beep(3100 + Math.random() * 600, 0.06, 0.015, "sine", 0.04); };
const whoosh = () => [300, 450, 650, 900].forEach((f, i) => beep(f, 0.12, 0.04, "sine", i * 0.05));
const pop = () => { beep(180, 0.12, 0.12, "square"); beep(1400, 0.25, 0.05, "triangle", 0.03); };
const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, i === 5 ? 0.9 : 0.22, 0.09, "triangle", i * 0.13));

/* =====================================================================
   PUBLIC DRAW SCREEN — only the lucky draw and the winner display.
   Employees and settings are managed in the admin panel at /admin.
   ===================================================================== */
export default function Home() {
  const { loaded, eligible, settings, history, setHistory } = useLuckyDrawStore();
  const onRecord = useCallback((rec: DrawRecord) => setHistory((h) => [...h, rec]), [setHistory]);
  if (!loaded) return null;
  return (
    <main>
      <Snowfall count={120} />
      <Stage eligible={eligible} settings={settings} history={history} onRecord={onRecord} />
    </main>
  );
}

/* =====================================================================
   DRAW STAGE: Santa picks a gift from his sack, and the gift opens to show the winner
   ===================================================================== */
const RUMMAGE_MS = 3600;   // Santa digging in the sack
const PULL_MS = 1300;      // one gift flying out of the sack
const PULL_STAGGER = 700;  // gap between gifts when there are 2 winners
const OPEN_MS = 1600;      // gift lands, shakes, then the lid pops off
const OPEN_STAGGER = 500;

type Current = { winners: Participant[]; round: number; poolSize: number };

function Stage(props: {
  eligible: Participant[]; settings: Settings; history: DrawRecord[]; onRecord: (r: DrawRecord) => void;
}) {
  const { eligible, settings, history, onRecord } = props;
  const [phase, setPhase] = useState<Phase>("idle");
  const [current, setCurrent] = useState<Current | null>(null);
  const [fire, setFire] = useState(0);
  const timers = useRef<number[]>([]);

  const count = Math.min(settings.winnerCount, eligible.length);

  const clearTimers = () => { timers.current.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers.current = []; };
  useEffect(() => clearTimers, []);

  const startDraw = useCallback(() => {
    if (phase !== "idle" || count === 0) return;
    // Winners are decided fairly up-front; the Santa animation is purely visual.
    const picked = pickWinners(eligible, count);
    const cur: Current = { winners: picked, round: history.length + 1, poolSize: eligible.length };
    const n = picked.length;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

    setCurrent(cur);
    setPhase("rummage");
    if (settings.sound) {
      const jingleId = window.setInterval(jingle, 150);
      timers.current.push(jingleId);
      at(RUMMAGE_MS, () => clearInterval(jingleId));
    }

    at(RUMMAGE_MS, () => { setPhase("pull"); if (settings.sound) whoosh(); });
    const revealAt = RUMMAGE_MS + (n - 1) * PULL_STAGGER + PULL_MS - 200;
    at(revealAt, () => setPhase("revealed"));
    for (let i = 0; i < n; i++) at(revealAt + OPEN_MS + i * OPEN_STAGGER, () => { if (settings.sound) pop(); });
    at(revealAt + OPEN_MS + (n - 1) * OPEN_STAGGER + 150, () => {
      setFire((f) => f + 1);
      if (settings.sound) fanfare();
      onRecord({ round: cur.round, at: new Date().toISOString(), poolSize: cur.poolSize, winners: picked });
    });
  }, [phase, count, eligible, settings.sound, history.length, onRecord]);

  const reset = () => { clearTimers(); setPhase("idle"); setCurrent(null); };

  /* keyboard: Space/Enter = draw / next draw, F = fullscreen */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (phase === "idle") startDraw(); else if (phase === "revealed") reset();
      } else if (e.key.toLowerCase() === "f") toggleFs();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, startDraw]);

  const winners = current?.winners ?? [];
  const sceneGifts = Math.max(1, winners.length);
  const openDelay = (i: number) => OPEN_MS / 1000 + i * (OPEN_STAGGER / 1000);
  const lastOpen = openDelay(winners.length - 1);

  return (
    <div className="stage">
      <Lights />
      <header className="stage-head">
        <p className="eyebrow">✦ Merry Christmas ✦</p>
        <h1 className="title">{settings.title}</h1>
        <p className="subtitle">{settings.subtitle}</p>
      </header>

      <div className="scene-wrap">
        <SantaScene phase={phase === "revealed" ? "reveal" : phase} gifts={sceneGifts} />
      </div>

      <footer className="controls">
        {phase === "idle" && (count === 0 ? (
          <p className="drum waiting">Waiting for participants…</p>
        ) : (
          <button className="btn btn-gold btn-xl" onClick={startDraw}>
            🎁 Start the draw
          </button>
        ))}
        {(phase === "rummage" || phase === "pull") && <p className="drum">Santa is picking a gift…</p>}
        <div className="util">
          <span>{eligible.length} gifts in Santa&apos;s sack</span>
          <button className="btn btn-ghost sm" onClick={toggleFs} title="Fullscreen (F)">⛶</button>
        </div>
      </footer>

      {/* winner announcement: the gift lands, opens, and the name comes out */}
      {phase === "revealed" && current && (
        <div className="reveal">
          <div className="reveal-card">
            <p className="eyebrow late" style={{ animationDelay: `${lastOpen + 0.3}s` }}>Ho ho ho!</p>
            <h2 className="congrats late" style={{ animationDelay: `${lastOpen + 0.3}s` }}>
              Congratulations{winners.length > 1 ? " to our winners" : ""}!
            </h2>
            <div className={`winners n${winners.length}`}>
              {winners.map((w, i) => (
                <div key={w.id} className="gift-reveal" style={{ "--open": `${openDelay(i)}s` } as React.CSSProperties}>
                  <Gift color={i % 2 ? "green" : "red"} className="opening" style={{ animationDelay: `${i * 0.25}s` }} />
                  <div className="burst" />
                  <div className="winner">
                    <div className="winner-name">{w.name}</div>
                    <div className="winner-meta">
                      <div><span>Employee ID</span><b>{w.employeeId || "—"}</b></div>
                      <div><span>Business Unit</span><b>{w.businessUnit || "—"}</b></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="late" style={{ animationDelay: `${lastOpen + 0.9}s` }}>
              <p className="draw-note">Round {current.round} · selected at random from {current.poolSize} participants</p>
              <button className="btn btn-gold btn-lg" onClick={reset}>Next draw</button>
            </div>
          </div>
        </div>
      )}
      <Confetti fireKey={fire} />
    </div>
  );
}

function toggleFs() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

/** String of twinkling fairy lights across the top. */
function Lights() {
  return (
    <div className="lights" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 4) * 0.4}s` }} />)}
    </div>
  );
}
