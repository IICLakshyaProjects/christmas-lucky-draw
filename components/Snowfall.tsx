"use client";
import { useEffect, useRef } from "react";

/**
 * Canvas snowfall with depth: distant flakes are small, slow and faint, near
 * ones are bigger and faster, and some are six-armed snow crystals that spin.
 * A gentle, changing wind drifts the whole field sideways.
 * `front` draws a few large soft flakes that fall in front of the scene.
 */
export default function Snowfall({ count = 140, front = false }: { count?: number; front?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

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

    // Pre-rendered sprites: much cheaper than drawing gradients every frame.
    const sprite = (draw: (c: CanvasRenderingContext2D, s: number) => void, s = 64) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = s;
      draw(cv.getContext("2d")!, s);
      return cv;
    };
    const dot = sprite((c, s) => {
      const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.35, "rgba(255,255,255,.85)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, s, s);
    });
    const crystal = sprite((c, s) => {
      c.translate(s / 2, s / 2);
      c.strokeStyle = "#fff"; c.lineWidth = 2.6; c.lineCap = "round";
      c.shadowColor = "rgba(200,230,255,.9)"; c.shadowBlur = 6;
      const r = s * 0.42;
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(0, 0); c.lineTo(0, -r);
        c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.22, -r * 0.75);
        c.moveTo(0, -r * 0.55); c.lineTo(r * 0.22, -r * 0.75);
        c.moveTo(0, -r * 0.3); c.lineTo(-r * 0.15, -r * 0.42);
        c.moveTo(0, -r * 0.3); c.lineTo(r * 0.15, -r * 0.42);
        c.stroke();
      }
    });

    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const flakes = Array.from({ length: count }, () => {
      const z = front ? rnd(0.85, 1) : Math.random() ** 1.6; // most flakes far away
      const isCrystal = !front && z > 0.45 && Math.random() < 0.3;
      return {
        x: Math.random() * w, y: Math.random() * h, z,
        size: front ? rnd(9, 18) : isCrystal ? 5 + z * 9 : 1 + z * 4.5,
        speed: front ? rnd(1.6, 2.6) : 0.25 + z * 1.3,
        sway: Math.random() * Math.PI * 2,
        o: front ? rnd(0.35, 0.6) : 0.3 + z * 0.65,
        rot: Math.random() * Math.PI, vr: rnd(-0.02, 0.02),
        crystal: isCrystal,
      };
    });

    const tick = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const wind = Math.sin(t / 4200) * 0.55 + Math.sin(t / 1600) * 0.2;
      for (const f of flakes) {
        f.y += f.speed;
        f.sway += 0.012;
        f.x += wind * (0.3 + f.z) + Math.sin(f.sway) * 0.35 * (0.4 + f.z);
        f.rot += f.vr;
        if (f.y > h + 20) { f.y = -20; f.x = Math.random() * w; }
        if (f.x > w + 20) f.x = -20; else if (f.x < -20) f.x = w + 20;
        ctx.globalAlpha = f.o;
        if (f.crystal) {
          ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
          ctx.drawImage(crystal, -f.size, -f.size, f.size * 2, f.size * 2);
          ctx.restore();
        } else {
          ctx.drawImage(dot, f.x - f.size, f.y - f.size, f.size * 2, f.size * 2);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [count, front]);

  return <canvas ref={ref} className={front ? "snow snow-front" : "snow"} aria-hidden />;
}
