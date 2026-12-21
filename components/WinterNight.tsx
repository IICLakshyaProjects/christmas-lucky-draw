"use client";

import type { CSSProperties } from "react";

/** Backdrop for the draw screen: a glowing moon and snowy ground with pine trees. */
export default function WinterNight() {
  return (
    <div className="winter" aria-hidden>
      <div className="moon" />
      <SnowGround />
    </div>
  );
}

/**
 * Santa's sleigh pulled by reindeer, flying across the sky past the moon and
 * leaving a trail of stardust. Rendered in its own layer so it passes in
 * front of the Santa scene but behind the title.
 */
export function SleighFlight() {
  return (
    <div className="sleigh-flight" aria-hidden>
      <div className="stardust">
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} style={{ "--i": i, left: `${(i * 61) % 100}%`, top: `${30 + ((i * 37) % 45)}%` } as CSSProperties}>
            {i % 3 ? "✦" : "✧"}
          </i>
        ))}
      </div>
      <svg className="sleigh-svg" viewBox="0 0 520 130">
        <defs>
          <radialGradient id="noseGlow">
            <stop offset="0" stopColor="#ff6b6b" stopOpacity="1" />
            <stop offset="1" stopColor="#ff2d2d" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* reins from the sleigh to every reindeer */}
        <g stroke="#f4c542" strokeWidth="1.6" fill="none" opacity=".85">
          <path d="M138 66 Q170 70 200 66" />
          <path d="M138 66 Q230 74 280 60" />
          <path d="M138 66 Q290 76 360 66" />
          <path d="M138 66 Q350 78 440 60" />
        </g>

        {/* reindeer: the back one of each pair is drawn smaller and darker for depth */}
        <Reindeer x={150} y={40} delay={0} />
        <Reindeer x={235} y={28} delay={-0.15} far />
        <Reindeer x={315} y={40} delay={-0.3} />
        <Reindeer x={395} y={26} delay={-0.45} rudolph />

        {/* sleigh */}
        <g className="sleigh-body">
          {/* sack of gifts */}
          <path d="M22 46 Q14 18 40 12 Q62 8 66 30 Q70 44 60 50 Z" fill="#8b5a2b" />
          <rect x="30" y="4" width="14" height="13" rx="2" fill="#2fae6f" transform="rotate(-12 37 10)" />
          <rect x="45" y="0" width="12" height="15" rx="2" fill="#e0263f" transform="rotate(10 51 7)" />
          <rect x="35.5" y="4" width="3" height="13" fill="#f4c542" transform="rotate(-12 37 10)" />
          {/* Santa */}
          <circle cx="92" cy="44" r="17" fill="#c8102e" />
          <path d="M100 36 Q118 40 128 54" stroke="#c8102e" strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="129" cy="56" r="5" fill="#1f5c3a" />
          <circle cx="98" cy="22" r="9.5" fill="#f6c9a8" />
          <path d="M90 22 Q90 40 101 40 Q110 38 108 24 Q102 30 98 29 Q94 30 90 22 Z" fill="#fdfbf5" />
          <path d="M88 18 Q92 2 108 8 Q112 12 104 16 Z" fill="#c8102e" />
          <rect x="87" y="14" width="20" height="5" rx="2.5" fill="#fdfbf5" />
          <circle cx="108" cy="9" r="3.5" fill="#fdfbf5" />
          {/* sleigh shell */}
          <path d="M10 44 Q6 76 36 80 L116 80 Q138 78 142 58 L128 58 Q122 66 104 64 L62 64 L52 38 Q28 32 10 44 Z" fill="#c8102e" stroke="#f4c542" strokeWidth="2.5" />
          <path d="M20 52 Q24 70 44 72 L100 72" stroke="#f4c542" strokeWidth="1.5" fill="none" opacity=".7" />
          {/* runners */}
          <path d="M30 80 L34 92 M110 80 L106 92" stroke="#f4c542" strokeWidth="3" />
          <path d="M8 92 L132 92 Q152 92 150 76" stroke="#f4c542" strokeWidth="4" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    </div>
  );
}

/** One reindeer, facing right, with galloping legs. */
function Reindeer({ x, y, delay, far, rudolph }: { x: number; y: number; delay: number; far?: boolean; rudolph?: boolean }) {
  const body = far ? "#6e4520" : "#8b5a2b";
  const belly = far ? "#9c7048" : "#c69a6b";
  return (
    <g transform={`translate(${x} ${y})${far ? " scale(.92)" : ""}`}>
      <g className="deer" style={{ animationDelay: `${delay}s` } as CSSProperties}>
        {/* legs (behind the body) */}
        <g stroke={body} strokeWidth="5" strokeLinecap="round">
          <line className="leg leg-b" x1="22" y1="44" x2="10" y2="60" style={{ animationDelay: `${delay}s` }} />
          <line className="leg leg-b" x1="28" y1="44" x2="18" y2="62" style={{ animationDelay: `${delay - 0.1}s` }} />
          <line className="leg leg-f" x1="56" y1="44" x2="72" y2="54" style={{ animationDelay: `${delay}s` }} />
          <line className="leg leg-f" x1="62" y1="44" x2="78" y2="50" style={{ animationDelay: `${delay - 0.1}s` }} />
        </g>
        {/* body */}
        <ellipse cx="40" cy="38" rx="28" ry="12" fill={body} />
        <ellipse cx="42" cy="43" rx="18" ry="5" fill={belly} opacity=".7" />
        <ellipse cx="12" cy="32" rx="5" ry="3.5" fill="#fdfbf5" />
        {/* harness with a bell */}
        <rect x="52" y="27" width="5" height="22" rx="2" fill="#b30f26" transform="rotate(-8 54 38)" />
        <circle cx="55" cy="49" r="3" fill="#f4c542" />
        {/* neck and head */}
        <path d="M58 34 L66 12 L76 14 L70 38 Z" fill={body} />
        <ellipse cx="78" cy="12" rx="11" ry="7" fill={body} transform="rotate(14 78 12)" />
        <ellipse cx="70" cy="5" rx="5" ry="2.5" fill={body} transform="rotate(-30 70 5)" />
        <circle cx="77" cy="9" r="1.6" fill="#1b1b1b" />
        {/* antlers */}
        <g stroke="#e8d2a6" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M72 4 Q66 -8 70 -16 M68 -6 L60 -10 M70 -12 L64 -18" />
          <path d="M77 3 Q80 -10 88 -14 M80 -6 L86 -4 M84 -12 L90 -20" />
        </g>
        {/* nose: Rudolph's glows red */}
        {rudolph ? (
          <>
            <circle className="nose-glow" cx="89" cy="15" r="12" fill="url(#noseGlow)" />
            <circle cx="89" cy="15" r="3.6" fill="#ff2d2d" />
          </>
        ) : (
          <circle cx="89" cy="15" r="2.6" fill="#2a1a12" />
        )}
      </g>
    </g>
  );
}

/** Snowy drifts along the bottom of the screen with a few pine trees. */
function SnowGround() {
  const trees = [
    { x: 3, s: 1.2 }, { x: 9, s: 0.85 }, { x: 14, s: 0.65 },
    { x: 85, s: 0.7 }, { x: 90.5, s: 1 }, { x: 96, s: 1.3 },
  ];
  return (
    <div className="snow-ground">
      {trees.map((t, i) => (
        <svg key={i} className="pine" viewBox="0 0 100 140" style={{ left: `${t.x}%`, height: `${t.s * 15}vh` }}>
          <rect x="44" y="118" width="12" height="20" fill="#3b2414" />
          <path d="M50 4 L82 52 L66 52 L92 90 L72 90 L98 124 L2 124 L28 90 L8 90 L34 52 L18 52 Z" fill="#0f3d2b" />
          <path d="M50 4 L64 26 Q56 30 50 24 Q44 30 36 26 Z M34 52 L66 52 L74 62 Q60 68 50 60 Q40 68 26 62 Z M28 90 L72 90 L82 102 Q64 108 50 98 Q36 108 18 102 Z"
            fill="#eaf4fb" opacity=".9" />
        </svg>
      ))}
      <svg className="drifts" viewBox="0 0 1440 160" preserveAspectRatio="none">
        <defs>
          <linearGradient id="snowFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b9d3e4" /><stop offset="1" stopColor="#5d7f95" />
          </linearGradient>
          <linearGradient id="snowNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#eef6fb" /><stop offset="1" stopColor="#8fb0c4" />
          </linearGradient>
        </defs>
        <path d="M0 70 Q180 30 360 62 T720 56 T1080 50 T1440 60 V160 H0 Z" fill="url(#snowFar)" opacity=".55" />
        <path d="M0 105 Q240 70 480 98 T960 92 T1440 96 V160 H0 Z" fill="url(#snowNear)" opacity=".9" />
      </svg>
    </div>
  );
}
