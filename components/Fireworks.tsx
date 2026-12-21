"use client";
import { useEffect, useRef } from "react";

/**
 * Full-screen fireworks for the winner reveal: rockets that burst into
 * peonies, rings, golden willows, crackling glitter and stars, plus two
 * flower-pot fountains spraying sparks from the bottom corners.
 * Runs while `active` is true.
 */
const PALETTES = [
  ["#ff4d5e", "#ffd1d6", "#ffffff"],   // red
  ["#3ddc84", "#b8ffd6", "#ffffff"],   // green
  ["#f4c542", "#ffe29a", "#fff6d8"],   // gold
  ["#6ec6ff", "#d6efff", "#ffffff"],   // icy blue
  ["#ff8fd8", "#ffd6f2", "#ffffff"],   // pink
  ["#c9a7ff", "#efe4ff", "#ffffff"],   // violet
];
type Kind = "peony" | "ring" | "willow" | "crackle" | "star";
const KINDS: Kind[] = ["peony", "peony", "ring", "willow", "crackle", "star"];

type Rocket = { x: number; y: number; vx: number; vy: number; ty: number; pal: string[]; kind: Kind; big: boolean };
type Spark = {
  x: number; y: number; vx: number; vy: number; life: number; max: number;
  color: string; size: number; drag: number; grav: number; flicker: boolean; crackle?: boolean;
};

export default function Fireworks({ active, onBurst }: { active: boolean; onBurst?: (big: boolean) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef(onBurst);
  burstRef.current = onBurst;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0, raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

    const launch = (x = rnd(w * 0.08, w * 0.92), big = Math.random() < 0.25) => {
      const ty = rnd(h * 0.1, h * 0.42);
      const vy = -Math.sqrt(2 * 0.12 * (h - ty)) * rnd(0.98, 1.02);
      rockets.push({ x, y: h + 10, vx: rnd(-1, 1), vy, ty, pal: pick(PALETTES), kind: pick(KINDS), big });
    };

    const explode = (r: Rocket) => {
      const n = r.big ? 160 : 100;
      const speed = r.big ? 7.5 : 5.5;
      burstRef.current?.(r.big);
      // bright flash at the centre
      sparks.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 0, max: 10, color: "#ffffff", size: r.big ? 70 : 45, drag: 1, grav: 0, flicker: false });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rnd(-0.05, 0.05);
        let s = speed * rnd(0.35, 1);
        let vx = Math.cos(a) * s, vy = Math.sin(a) * s;
        let color = r.pal[i % 3 === 0 ? 1 : 0];
        let max = rnd(55, 85), drag = 0.965, grav = 0.06, size = rnd(1.6, 2.6), flicker = Math.random() < 0.3;
        if (r.kind === "ring") { s = speed * rnd(0.92, 1); vx = Math.cos(a) * s; vy = Math.sin(a) * s; }
        if (r.kind === "star") {
          // five-pointed star shape: radius varies with the angle
          const k = 0.55 + 0.45 * Math.abs(Math.cos((a * 5) / 2));
          vx = Math.cos(a) * speed * k; vy = Math.sin(a) * speed * k;
        }
        if (r.kind === "willow") { color = pick(["#f4c542", "#ffd97a", "#ffb347"]); max = rnd(110, 150); drag = 0.975; grav = 0.035; flicker = true; }
        if (r.kind === "crackle") { color = pick(["#ffffff", "#fff6d8", r.pal[0]]); max = rnd(40, 60); }
        sparks.push({ x: r.x, y: r.y, vx, vy, life: 0, max, color, size, drag, grav, flicker, crackle: r.kind === "crackle" });
      }
    };

    const fountain = (x: number, dir: number) => {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + dir * rnd(0.05, 0.45);
        const s = rnd(6, 10.5);
        sparks.push({
          x, y: h, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: rnd(45, 70),
          color: pick(["#ffd97a", "#fff6d8", "#f4c542", "#ffb347"]), size: rnd(1.2, 2.2),
          drag: 0.985, grav: 0.16, flicker: true,
        });
      }
    };

    let nextLaunch = 0, frame = 0;
    const tick = (t: number) => {
      frame++;

      // fade old pixels instead of clearing, which leaves glowing trails
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      if (t >= nextLaunch) {
        launch();
        if (Math.random() < 0.35) launch(); // sometimes a pair
        nextLaunch = t + rnd(260, 700);
      }
      if (frame === 1 || frame % 240 === 0) { launch(w * 0.25, true); launch(w * 0.75, true); } // big salvo
      fountain(w * 0.04, 1);
      fountain(w * 0.96, -1);

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.vy += 0.12; r.x += r.vx; r.y += r.vy;
        // rocket trail
        sparks.push({ x: r.x, y: r.y, vx: rnd(-0.3, 0.3), vy: rnd(0.5, 1.5), life: 0, max: 18, color: "#ffd97a", size: 1.4, drag: 0.95, grav: 0.02, flicker: true });
        if (r.vy >= 0 || r.y <= r.ty) { explode(r); rockets.splice(i, 1); }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life++;
        if (p.life >= p.max) {
          // crackle sparks end with a tiny glittering pop
          if (p.crackle && Math.random() < 0.5)
            for (let k = 0; k < 4; k++)
              sparks.push({ x: p.x, y: p.y, vx: rnd(-1.5, 1.5), vy: rnd(-1.5, 1.5), life: 0, max: 10, color: "#ffffff", size: 1.1, drag: 0.9, grav: 0, flicker: true });
          sparks.splice(i, 1); continue;
        }
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav; p.x += p.vx; p.y += p.vy;
        const fade = 1 - p.life / p.max;
        if (p.flicker && Math.random() < 0.3) continue;
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        if (p.size > 20) {
          // centre flash: soft radial glow
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * fade);
          g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * fade, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + 0.4 * fade), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(tick);
    };

    if (!active) return () => window.removeEventListener("resize", resize);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); ctx.clearRect(0, 0, w, h); };
  }, [active]);

  return <canvas ref={ref} className="fireworks" aria-hidden />;
}
