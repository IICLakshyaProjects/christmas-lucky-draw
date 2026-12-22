"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Snowfall from "@/components/Snowfall";
import Confetti from "@/components/Confetti";
import Fireworks from "@/components/Fireworks";
import WinterNight, { SleighFlight } from "@/components/WinterNight";
import SantaScene, { Gift } from "@/components/SantaScene";
import { pickWinners, pickWinnersDistinct } from "@/lib/random";
import { buKey, distinctBuSlots, type DrawRecord, type Participant } from "@/lib/participants";
import { Settings, useLuckyDrawStore } from "@/lib/store";
import { lobby, music, sfx } from "@/lib/sound";

type Phase = "idle" | "rummage" | "pull" | "revealed";

/* =====================================================================
   PUBLIC DRAW SCREEN — only the lucky draw and the winner display.
   Employees and settings are managed in the admin panel at /admin.
   ===================================================================== */
export default function Home() {
  const { loaded, eligible, participants, settings, history, setHistory } = useLuckyDrawStore();
  const onRecord = useCallback((rec: DrawRecord) => setHistory((h) => [...h, rec]), [setHistory]);
  if (!loaded) return null;
  return (
    <main>
      <Snowfall count={170} />
      <Stage eligible={eligible} total={participants.length} settings={settings} history={history} onRecord={onRecord} />
      <Snowfall count={14} front />
    </main>
  );
}

/* =====================================================================
   DRAW STAGE: Santa picks a gift from his sack, and the gift opens to show the winner
   ===================================================================== */
const RUMMAGE_MS = 7600;   // Santa digging in the sack (builds suspense with the music)
const PULL_MS = 1300;      // one gift flying out of the sack
const PULL_STAGGER = 700;  // gap between gifts when there are 2 winners
const OPEN_MS = 1600;      // gift lands, shakes, then the lid pops off
const OPEN_STAGGER = 500;

type Current = { winners: Participant[]; round: number; poolSize: number };

function Stage(props: {
  eligible: Participant[]; total: number; settings: Settings; history: DrawRecord[]; onRecord: (r: DrawRecord) => void;
}) {
  const { eligible, total, settings, history, onRecord } = props;
  const [phase, setPhase] = useState<Phase>("idle");
  const [current, setCurrent] = useState<Current | null>(null);
  const [fire, setFire] = useState(0);
  const [celebrate, setCelebrate] = useState(false); // fireworks + boosted music
  const timers = useRef<number[]>([]);

  const count = Math.min(settings.winnerCount, settings.onePerBU ? distinctBuSlots(eligible) : eligible.length);

  const clearTimers = () => { timers.current.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers.current = []; };
  useEffect(() => { music.preload(); return () => { clearTimers(); music.stop(0.3); }; }, []);
  // Muted from the admin panel mid-draw: fade the song out.
  useEffect(() => { if (!settings.sound) music.stop(0.3); }, [settings.sound]);
  // Jingle Bells loops on the main screen (from the first click / key press) until
  // "Start the draw", and starts again after "Next draw" brings us back here.
  useEffect(() => {
    if (phase === "idle" && settings.sound) lobby.play(); else lobby.stop();
  }, [phase, settings.sound]);
  useEffect(() => () => lobby.stop(0.2), []);

  const startDraw = useCallback(() => {
    if (phase !== "idle" || count === 0) return;
    // Winners are decided fairly up-front; the Santa animation is purely visual.
    const picked = settings.onePerBU ? pickWinnersDistinct(eligible, count, buKey) : pickWinners(eligible, count);
    const cur: Current = { winners: picked, round: history.length + 1, poolSize: eligible.length };
    const n = picked.length;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

    setCurrent(cur);
    setPhase("rummage");
    if (settings.sound) music.start();

    at(RUMMAGE_MS, () => { setPhase("pull"); if (settings.sound) sfx.whoosh(); });
    const revealAt = RUMMAGE_MS + (n - 1) * PULL_STAGGER + PULL_MS - 200;
    at(revealAt, () => setPhase("revealed"));
    for (let i = 0; i < n; i++) at(revealAt + OPEN_MS + i * OPEN_STAGGER, () => { if (settings.sound) sfx.pop(); });
    at(revealAt + OPEN_MS + (n - 1) * OPEN_STAGGER + 150, () => {
      setFire((f) => f + 1);
      setCelebrate(true);
      if (settings.sound) music.boost();
      onRecord({ round: cur.round, at: new Date().toISOString(), poolSize: cur.poolSize, winners: picked });
    });
  }, [phase, count, eligible, settings.sound, settings.onePerBU, history.length, onRecord]);

  const reset = () => { clearTimers(); music.stop(); setCelebrate(false); setPhase("idle"); setCurrent(null); };
  const onBurst = useCallback((big: boolean) => { if (settings.sound) sfx.bang(big); }, [settings.sound]);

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
      <WinterNight />
      {phase === "idle" && <SleighFlight />}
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
          <p className="drum waiting">{total === 0 ? "Waiting for participants…" : "No eligible participants left"}</p>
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
        <div className={`reveal ${celebrate ? "celebrate" : ""}`}>
          <div className="reveal-sky" aria-hidden>
            {Array.from({ length: 60 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 53) % 100}%`, top: `${(i * 31) % 100}%`, animationDelay: `${(i % 7) * 0.35}s` } as React.CSSProperties} />
            ))}
          </div>
          <div className="rays" aria-hidden />
          <Fireworks active={celebrate} onBurst={onBurst} />
          <Ornaments />
          <div className="corner-tree left" aria-hidden>🎄</div>
          <div className="corner-tree right" aria-hidden>🎄</div>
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
                    <div className="winner-shine" aria-hidden />
                    <div className="winner-ribbon">🏆 Lucky Winner</div>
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

/** Baubles hanging from the top of the winner screen, swaying gently. */
function Ornaments() {
  const items = [
    { x: 6, len: 90, c: "red" }, { x: 14, len: 150, c: "gold" }, { x: 23, len: 70, c: "green" },
    { x: 77, len: 80, c: "green" }, { x: 86, len: 140, c: "red" }, { x: 94, len: 95, c: "gold" },
  ];
  return (
    <div className="ornaments" aria-hidden>
      {items.map((o, i) => (
        <span key={i} className={`ornament ${o.c}`} style={{ left: `${o.x}%`, "--len": `${o.len}px`, animationDelay: `${i * -0.7}s` } as React.CSSProperties} />
      ))}
      <span className="star-top">⭐</span>
    </div>
  );
}

/** String of twinkling fairy lights across the top. */
function Lights() {
  return (
    <div className="lights" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 4) * 0.4}s` }} />)}
    </div>
  );
}
