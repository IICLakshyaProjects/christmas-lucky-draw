"use client";

import { useEffect, useState, type CSSProperties } from "react";

export type ScenePhase = "idle" | "rummage" | "pull" | "reveal";

const GIFT_COLORS = ["red", "green"] as const;

/** Lines Santa says while digging, shown one after another to build suspense. */
const RUMMAGE_LINES = [
  "Hmm… let me find the right gift…",
  "So many nice people this year!",
  "Not this one… not this one…",
  "Ooh, I think I've got it…",
];
const LINE_MS = 1900;

/** A gift box drawn in CSS. `color` picks the wrapping paper. */
export function Gift({ color = "red", className = "", style }: { color?: "red" | "green"; className?: string; style?: CSSProperties }) {
  return (
    <div className={`gift ${color} ${className}`} style={style} aria-hidden>
      <div className="gift-box" />
      <div className="gift-lid"><span className="gift-bow">🎀</span></div>
    </div>
  );
}

/**
 * Santa standing next to his sack of gifts.
 *  idle    – Santa gently bobs, waiting
 *  rummage – his arm digs around inside the sack, which wobbles and sparkles
 *  pull    – he pulls the gift(s) out and they fly up toward the audience
 */
export default function SantaScene({ phase, gifts }: { phase: ScenePhase; gifts: number }) {
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (phase !== "rummage") return;
    setLine(0);
    const id = window.setInterval(() => setLine((l) => Math.min(l + 1, RUMMAGE_LINES.length - 1)), LINE_MS);
    return () => clearInterval(id);
  }, [phase]);

  const bubble =
    phase === "idle" ? "Ho ho ho! Who's been nice this year?" :
    phase === "rummage" ? RUMMAGE_LINES[line] :
    phase === "pull" ? "Here it is!" : "";

  return (
    <div className={`scene ${phase}`}>
      {bubble && <div className="bubble" key={bubble}>{bubble}</div>}

      <svg viewBox="0 0 460 420" className="santa-svg" role="img" aria-label="Santa with his sack of gifts">
        {/* ground shadow */}
        <ellipse cx="250" cy="408" rx="210" ry="12" fill="rgba(0,0,0,.35)" />

        <g className="santa">
          {/* boots */}
          <rect x="102" y="372" width="40" height="34" rx="10" fill="#1b1b1b" />
          <rect x="158" y="372" width="40" height="34" rx="10" fill="#1b1b1b" />

          {/* left arm (away from the sack) */}
          <path d="M82 222 Q52 262 58 302" stroke="#b30f26" strokeWidth="34" strokeLinecap="round" fill="none" />
          <circle cx="58" cy="304" r="17" fill="#fdfbf5" />
          <circle cx="57" cy="318" r="15" fill="#1f5c3a" />

          {/* coat */}
          <ellipse cx="150" cy="292" rx="86" ry="94" fill="#c8102e" />
          <ellipse cx="128" cy="270" rx="40" ry="60" fill="#e0263f" opacity=".35" />
          <rect x="140" y="205" width="20" height="165" fill="#fdfbf5" />
          <rect x="64" y="358" width="172" height="24" rx="12" fill="#fdfbf5" />
          {/* belt */}
          <rect x="65" y="286" width="170" height="22" fill="#1b1b1b" />
          <rect x="135" y="282" width="30" height="30" rx="4" fill="none" stroke="#f4c542" strokeWidth="5" />

          {/* head */}
          <g className="head">
            <circle cx="150" cy="160" r="40" fill="#f6c9a8" />
            <circle cx="128" cy="170" r="8" fill="#f19c9c" opacity=".7" />
            <circle cx="172" cy="170" r="8" fill="#f19c9c" opacity=".7" />
            <path d="M106 160 Q100 248 150 266 Q200 248 194 160 Q176 196 150 194 Q124 196 106 160 Z" fill="#fdfbf5" />
            <ellipse cx="136" cy="181" rx="18" ry="9" fill="#fdfbf5" transform="rotate(12 136 181)" />
            <ellipse cx="164" cy="181" rx="18" ry="9" fill="#fdfbf5" transform="rotate(-12 164 181)" />
            <circle cx="150" cy="170" r="8" fill="#e8907a" />
            <g className="eyes">
              <circle cx="136" cy="153" r="4.5" fill="#2a1a12" />
              <circle cx="164" cy="153" r="4.5" fill="#2a1a12" />
            </g>
            <path d="M126 142 Q136 136 144 141" stroke="#fdfbf5" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M156 141 Q164 136 174 142" stroke="#fdfbf5" strokeWidth="5" strokeLinecap="round" fill="none" />
            {/* hat */}
            <path d="M108 136 Q128 58 196 70 Q228 80 230 118 Q206 96 190 136 Z" fill="#c8102e" />
            <rect x="100" y="124" width="100" height="24" rx="12" fill="#fdfbf5" />
            <circle cx="230" cy="122" r="13" fill="#fdfbf5" />
          </g>
        </g>

        {/* right arm, reaching into the sack (drawn before the sack so the hand disappears inside it) */}
        <g className="arm">
          <path d="M218 222 Q250 250 272 286" stroke="#b30f26" strokeWidth="34" strokeLinecap="round" fill="none" />
          <circle cx="274" cy="290" r="17" fill="#fdfbf5" />
          <circle cx="282" cy="303" r="15" fill="#1f5c3a" />
        </g>

        {/* sack */}
        <g className="sack">
          <ellipse cx="362" cy="212" rx="58" ry="14" fill="#3e230d" />
          {/* gifts peeking out */}
          <rect x="322" y="186" width="30" height="28" rx="3" fill="#c8102e" transform="rotate(-12 337 200)" />
          <rect x="333" y="184" width="6" height="30" fill="#f4c542" transform="rotate(-12 337 200)" />
          <rect x="366" y="180" width="34" height="34" rx="3" fill="#1f7a4d" transform="rotate(10 383 197)" />
          <rect x="380" y="180" width="6" height="34" fill="#f4c542" transform="rotate(10 383 197)" />
          <path d="M262 404 Q246 300 302 230 Q300 216 316 212 Q362 224 410 212 Q426 216 422 230 Q478 300 462 404 Q362 428 262 404 Z" fill="#8b5a2b" />
          <path d="M300 236 Q262 310 278 396 Q300 404 318 406 Q296 320 330 238 Z" fill="#a8733d" opacity=".55" />
          <path d="M302 232 Q362 246 422 232" stroke="#5a3515" strokeWidth="9" strokeLinecap="round" fill="none" />
          <rect x="376" y="300" width="44" height="40" rx="6" fill="#6e4520" transform="rotate(-8 398 320)" />
          <path d="M380 306 l36 -5 M382 318 l36 -5 M384 330 l36 -5" stroke="#8b5a2b" strokeWidth="2" strokeDasharray="4 4" transform="rotate(-8 398 320)" />
        </g>
      </svg>

      {/* sparkles flying out of the sack while Santa rummages */}
      {phase === "rummage" && (
        <div className="sparkles" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ "--i": i, "--x": `${((i * 37) % 100) - 50}px` } as CSSProperties}>{i % 3 === 0 ? "✦" : "✧"}</i>
          ))}
        </div>
      )}

      {/* the chosen gift(s) coming out of the sack */}
      {phase === "pull" &&
        Array.from({ length: gifts }, (_, i) => (
          <Gift key={i} color={GIFT_COLORS[i % 2]} className="pulled" style={{ animationDelay: `${i * 0.7}s` }} />
        ))}
    </div>
  );
}
