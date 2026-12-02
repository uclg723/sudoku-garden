/**
 * Celebration — full-screen canvas effect shown on the completion screen.
 *
 *   mode "fireworks": rockets launch from the bottom and burst (peony, ring,
 *                     golden willow), ending in a finale volley. ~7s, then stops.
 *   mode "bloom":     flowers grow from the bottom edge — stems, leaves, then
 *                     petals opening one by one — with petals drifting down.
 *                     Settles after ~14s and keeps the garden as the final frame.
 *   mode "party":     balloons rise from the bottom and confetti flutters down.
 *                     ~8s, then stops.
 *
 * Purely decorative: pointer-events none, aria-hidden, sits behind content.
 * Honors prefers-reduced-motion (fireworks/party skipped, garden drawn fully grown).
 */
import { useEffect, useRef } from "react";

export type CelebrationMode = "fireworks" | "bloom" | "party";

const FIREWORK_COLORS = ["#E8553D", "#F2A93B", "#3E9E74", "#3F7FD9", "#D94F8C", "#8E63D6"];
const GOLD = "#E9B949";
const PETAL_COLORS = ["#E58BA8", "#F2A07B", "#F5CD6A", "#B79CE0", "#EE7C8E", "#F0B6C8"];
const CENTER_COLORS = ["#E9A93A", "#8A5A2B", "#F4C95D"];

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[(Math.random() * arr.length) | 0];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeOutBack = (t: number) => {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export function Celebration({ mode }: { mode: CelebrationMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stop =
      mode === "fireworks"
        ? reduced
          ? () => {}
          : runFireworks(ctx, () => ({ w, h }))
        : mode === "party"
          ? reduced
            ? () => {}
            : runParty(ctx, () => ({ w, h }))
          : runBloom(ctx, () => ({ w, h }), reduced);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}

type Size = () => { w: number; h: number };

// ---------------------------------------------------------------- fireworks

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  kind: "peony" | "ring" | "willow";
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  friction: number;
  width: number;
  twinkle: boolean;
}

interface Flash {
  x: number;
  y: number;
  r: number;
  life: number;
  color: string;
}

function runFireworks(ctx: CanvasRenderingContext2D, size: Size): () => void {
  const rockets: Rocket[] = [];
  const sparks: Spark[] = [];
  const flashes: Flash[] = [];
  const schedule = [0, 0.35, 0.8, 1.2, 1.6, 2.1, 2.5, 3.0, 3.4, 3.9, 4.5, 4.58, 4.66, 4.74, 4.85];
  const kinds: Rocket["kind"][] = ["peony", "ring", "peony", "willow", "peony", "ring", "willow", "peony", "ring", "peony", "willow", "peony", "ring", "peony", "willow"];
  let next = 0;
  let raf = 0;
  const start = performance.now();
  let last = start;

  const launch = (kind: Rocket["kind"]) => {
    const { w, h } = size();
    const gravity = 0.06;
    const targetY = rand(h * 0.12, h * 0.42);
    const vy = -Math.sqrt(2 * gravity * (h - targetY));
    rockets.push({
      x: rand(w * 0.15, w * 0.85),
      y: h + 4,
      vx: rand(-0.6, 0.6),
      vy,
      color: kind === "willow" ? GOLD : pick(FIREWORK_COLORS),
      kind,
    });
  };

  const burst = (r: Rocket) => {
    const { w, h } = size();
    const scale = clamp(Math.min(w, h) / 650, 0.6, 1.3);
    const second = pick(FIREWORK_COLORS);
    flashes.push({ x: r.x, y: r.y, r: 60 * scale, life: 1, color: r.color });
    if (r.kind === "ring") {
      const n = 48;
      const speed = 4.2 * scale;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        sparks.push({
          x: r.x, y: r.y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          life: 70, maxLife: 70,
          color: i % 2 ? r.color : second,
          gravity: 0.045, friction: 0.972, width: 2.2, twinkle: false,
        });
      }
    } else if (r.kind === "willow") {
      for (let i = 0; i < 60; i++) {
        const a = rand(0, TAU);
        const s = rand(0.8, 3.2) * scale;
        const life = rand(110, 150);
        sparks.push({
          x: r.x, y: r.y,
          vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life, maxLife: life,
          color: GOLD,
          gravity: 0.028, friction: 0.985, width: 1.8, twinkle: true,
        });
      }
    } else {
      for (let i = 0; i < 80; i++) {
        const a = (i / 80) * TAU + rand(-0.05, 0.05);
        const s = rand(1.6, 5) * scale;
        const life = rand(55, 85);
        sparks.push({
          x: r.x, y: r.y,
          vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life, maxLife: life,
          color: Math.random() < 0.82 ? r.color : second,
          gravity: 0.05, friction: 0.975, width: 2.4, twinkle: false,
        });
      }
    }
  };

  const frame = (now: number) => {
    const { w, h } = size();
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;
    const t = (now - start) / 1000;

    while (next < schedule.length && t >= schedule[next]) {
      launch(kinds[next]);
      next++;
    }

    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";

    // Flashes.
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.life -= 0.06 * dt;
      if (f.life <= 0) {
        flashes.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, f.color);
      g.addColorStop(1, "transparent");
      ctx.globalAlpha = f.life * 0.35;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }

    // Rockets with a short trail.
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy += 0.06 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r.x - r.vx * 4, r.y - r.vy * 4);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      if (r.vy >= -0.4) {
        burst(r);
        rockets.splice(i, 1);
      }
    }

    // Sparks drawn as short streaks along their velocity.
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const f = Math.pow(s.friction, dt);
      s.vx *= f;
      s.vy = s.vy * f + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0 || s.y > h + 20) {
        sparks.splice(i, 1);
        continue;
      }
      let alpha = Math.min(1, (s.life / s.maxLife) * 1.4);
      if (s.twinkle && Math.random() < 0.25) alpha *= 0.3;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 2.5, s.y - s.vy * 2.5);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const done = next >= schedule.length && rockets.length === 0 && sparks.length === 0 && flashes.length === 0;
    if (done) {
      ctx.clearRect(0, 0, w, h);
      return;
    }
    raf = requestAnimationFrame(frame);
  };

  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

// ---------------------------------------------------------------- party

const BALLOON_COLORS = ["#E8553D", "#F2A93B", "#3E9E74", "#3F7FD9", "#D94F8C", "#8E63D6", "#E9B949"];
const CONFETTI_COLORS = [...BALLOON_COLORS, "#7EC8E3", "#F7C8D0"];

interface Balloon {
  x: number;
  y: number;
  vy: number;
  swayAmp: number;
  swayPhase: number;
  r: number;
  color: string;
  delay: number;
}

interface Confetti {
  x: number;
  y: number;
  vy: number;
  vx: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  delay: number;
}

const PARTY_S = 8;

function runParty(ctx: CanvasRenderingContext2D, size: Size): () => void {
  let balloons: Balloon[] = [];
  let confetti: Confetti[] = [];
  let builtFor = "";
  let raf = 0;
  const start = performance.now();

  const build = () => {
    const { w, h } = size();
    const key = `${w}x${h}`;
    if (key === builtFor) return;
    builtFor = key;
    const scale = clamp(Math.min(w, h) / 700, 0.7, 1.3);
    balloons = Array.from({ length: 14 }, (_, i) => ({
      x: rand(w * 0.06, w * 0.94),
      y: h + rand(30, 140),
      vy: rand(55, 110) * scale,
      swayAmp: rand(10, 26) * scale,
      swayPhase: rand(0, TAU),
      r: rand(16, 28) * scale,
      color: pick(BALLOON_COLORS),
      delay: i * 0.35 + rand(0, 0.3),
    }));
    confetti = Array.from({ length: 90 }, (_, i) => ({
      x: rand(0, w),
      y: rand(-h * 0.6, -12),
      vy: rand(90, 190) * scale,
      vx: rand(-22, 22),
      rot: rand(0, TAU),
      vr: rand(-6, 6),
      w: rand(6, 11) * scale,
      h: rand(9, 16) * scale,
      color: pick(CONFETTI_COLORS),
      delay: i * 0.05 + rand(0, 0.4),
    }));
  };

  let last = start;
  const frame = (now: number) => {
    build();
    const { w, h } = size();
    const t = (now - start) / 1000;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);

    let alive = false;

    // Balloons: rise with a gentle sway, string trailing below.
    for (const b of balloons) {
      const local = t - b.delay;
      if (local <= 0) {
        alive = true;
        continue;
      }
      const y = b.y - b.vy * local;
      if (y < -b.r * 2.4) continue; // off the top
      alive = true;
      const x = b.x + Math.sin(t * 1.1 + b.swayPhase) * b.swayAmp;
      ctx.save();
      ctx.translate(x, y);
      // String.
      ctx.strokeStyle = "rgba(80,70,60,0.4)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, b.r * 1.15);
      ctx.quadraticCurveTo(b.swayAmp * 0.4, b.r * 1.9, 0, b.r * 2.6);
      ctx.stroke();
      // Body with a soft highlight.
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.r * 0.82, b.r, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(-b.r * 0.3, -b.r * 0.35, b.r * 0.18, b.r * 0.3, -0.5, 0, TAU);
      ctx.fill();
      // Knot.
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(-b.r * 0.14, b.r * 1.02);
      ctx.lineTo(b.r * 0.14, b.r * 1.02);
      ctx.lineTo(0, b.r * 1.24);
      ctx.fill();
      ctx.restore();
    }

    // Confetti: fluttering rectangles.
    for (const c of confetti) {
      const local = t - c.delay;
      if (local <= 0) {
        alive = true;
        continue;
      }
      const y = c.y + c.vy * local;
      const x = c.x + c.vx * local + Math.sin(t * 2.2 + c.rot) * 14;
      if (y > h + 20) continue;
      alive = true;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.rot + c.vr * local);
      // Fold illusion: squash the height with a sine.
      ctx.scale(1, Math.abs(Math.sin(t * 3 + c.rot)) * 0.8 + 0.2);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    if (alive && t < PARTY_S) {
      raf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
  };

  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

// ---------------------------------------------------------------- bloom

interface Flower {
  baseX: number;
  height: number;
  curve: number;
  delay: number;
  petals: number;
  petalLen: number;
  petalWid: number;
  color: string;
  inner: string;
  center: string;
  rot: number;
  phase: number;
  leafAt: number;
}

interface FallingPetal {
  x: number;
  y: number;
  vy: number;
  rot: number;
  vr: number;
  phase: number;
  size: number;
  color: string;
  delay: number;
}

const BLOOM_SETTLE_S = 14;

function runBloom(ctx: CanvasRenderingContext2D, size: Size, reduced: boolean): () => void {
  let flowers: Flower[] = [];
  let falling: FallingPetal[] = [];
  let builtFor = "";
  let raf = 0;
  const start = performance.now();

  const build = () => {
    const { w, h } = size();
    const key = `${w}x${h}`;
    if (key === builtFor) return;
    builtFor = key;
    const scale = clamp(Math.min(w, h) / 700, 0.6, 1.25);
    const count = clamp(Math.round(w / 85), 5, 13);
    flowers = Array.from({ length: count }, (_, i) => {
      const slot = w / count;
      const color = pick(PETAL_COLORS);
      return {
        baseX: slot * (i + 0.5) + rand(-slot * 0.25, slot * 0.25),
        height: rand(0.12, 0.3) * h,
        curve: rand(-30, 30) * scale,
        delay: rand(0, 1.6) + (i % 2) * 0.3,
        petals: pick([5, 5, 6, 7, 8]),
        petalLen: rand(18, 28) * scale,
        petalWid: rand(10, 15) * scale,
        color,
        inner: shade(color, 0.18),
        center: pick(CENTER_COLORS),
        rot: rand(0, TAU),
        phase: rand(0, TAU),
        leafAt: rand(0.35, 0.55),
      };
    });
    falling = Array.from({ length: 22 }, () => ({
      x: rand(0, w),
      y: rand(-h * 0.3, -10),
      vy: rand(0.5, 1.1) * scale,
      rot: rand(0, TAU),
      vr: rand(-0.03, 0.03),
      phase: rand(0, TAU),
      size: rand(5, 9) * scale,
      color: pick(PETAL_COLORS),
      delay: rand(1.5, 7),
    }));
  };

  const stemPoint = (f: Flower, p: number, sway: number, h: number) => {
    const x0 = f.baseX;
    const y0 = h + 4;
    const tipX = f.baseX + f.curve + sway;
    const tipY = h - f.height;
    const cx = f.baseX + f.curve * 1.6;
    const cy = h - f.height * 0.5;
    const u = 1 - p;
    return {
      x: u * u * x0 + 2 * u * p * cx + p * p * tipX,
      y: u * u * y0 + 2 * u * p * cy + p * p * tipY,
    };
  };

  const drawFlower = (f: Flower, t: number, h: number) => {
    const local = t - f.delay;
    if (local <= 0) return;
    const grow = easeOutCubic(local / 1.3);
    const sway = Math.sin(t * 1.2 + f.phase) * f.height * 0.035 * grow;

    // Stem, drawn up to the grown fraction.
    ctx.strokeStyle = "#4E7862";
    ctx.lineWidth = Math.max(2, f.petalWid * 0.22);
    ctx.lineCap = "round";
    ctx.beginPath();
    const steps = 24;
    for (let k = 0; k <= steps; k++) {
      const pt = stemPoint(f, (k / steps) * grow, sway * (k / steps), h);
      if (k === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();

    // Two leaves.
    const leafGrow = easeOutBack((local - 0.6) / 0.7);
    if (leafGrow > 0) {
      const lp = stemPoint(f, f.leafAt, sway * f.leafAt, h);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(lp.x, lp.y + (side > 0 ? f.height * 0.08 : 0));
        ctx.rotate(side * 0.9 - 0.2 * side);
        ctx.fillStyle = side > 0 ? "#6E9C7C" : "#5D8A6C";
        ctx.beginPath();
        ctx.ellipse(side * f.petalLen * 0.45 * leafGrow, 0, f.petalLen * 0.5 * leafGrow, f.petalWid * 0.28 * leafGrow, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // Petals open one by one, then the center.
    const tip = stemPoint(f, 1, sway, h);
    const bloomStart = 1.15;
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(f.rot + Math.sin(t * 0.6 + f.phase) * 0.05);
    for (let layer = 0; layer < 2; layer++) {
      const len = layer === 0 ? f.petalLen : f.petalLen * 0.62;
      const wid = layer === 0 ? f.petalWid : f.petalWid * 0.7;
      ctx.fillStyle = layer === 0 ? f.color : f.inner;
      for (let k = 0; k < f.petals; k++) {
        const s = easeOutBack((local - bloomStart - k * 0.07 - layer * 0.25) / 0.55);
        if (s <= 0) continue;
        const a = (k / f.petals) * TAU + (layer ? Math.PI / f.petals : 0);
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(len * 0.5 * s, 0, len * 0.5 * s, wid * 0.5 * s, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
    const cs = easeOutBack((local - bloomStart - 0.45) / 0.5);
    if (cs > 0) {
      ctx.fillStyle = f.center;
      ctx.beginPath();
      ctx.arc(0, 0, f.petalWid * 0.42 * cs, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.arc(-f.petalWid * 0.12 * cs, -f.petalWid * 0.12 * cs, f.petalWid * 0.12 * cs, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawFalling = (t: number, dt: number, h: number, w: number) => {
    for (const p of falling) {
      if (t < p.delay) continue;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const x = p.x + Math.sin(t * 1.4 + p.phase) * 18;
      if (p.y > h + 20) continue;
      if (x < -20 || x > w + 20) continue;
      ctx.save();
      ctx.translate(x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  let last = start;
  const frame = (now: number) => {
    build();
    const { w, h } = size();
    const t = reduced ? 99 : (now - start) / 1000;
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const f of flowers) drawFlower(f, t, h);
    if (!reduced) drawFalling(t, dt, h, w);
    if (!reduced && t < BLOOM_SETTLE_S) raf = requestAnimationFrame(frame);
  };

  raf = requestAnimationFrame(frame);
  // Redraw the settled garden if the window is resized after it stops.
  const onResize = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  };
  window.addEventListener("resize", onResize);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
  };
}

/** Lighten (+) or darken (-) a hex color by mixing toward white or black. */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
