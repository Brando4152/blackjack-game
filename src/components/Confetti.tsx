import { useEffect, useRef, useCallback } from 'react';

interface ConfettiProps {
  active: boolean;
  type?: 'win' | 'blackjack';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  rotV: number;
  w: number;
  h: number;
  color: string;
  opacity: number;
}

const WIN_COLORS = ['#22c55e', '#4ade80', '#10b981', '#34d399', '#fbbf24', '#f59e0b'];
const BJ_COLORS = ['#fbbf24', '#f59e0b', '#d97706', '#fcd34d', '#a855f7', '#7c3aed', '#ec4899', '#f472b6', '#22c55e'];

export function Confetti({ active, type = 'win' }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);

  const spawn = useCallback((): Particle[] => {
    const colors = type === 'blackjack' ? BJ_COLORS : WIN_COLORS;
    const n = type === 'blackjack' ? 180 : 100;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;
    return Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 10;
      return {
        x: cx + (Math.random() - 0.5) * 300,
        y: cy + (Math.random() - 0.5) * 100,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 6,
        rot: Math.random() * 360,
        rotV: (Math.random() - 0.5) * 18,
        w: 5 + Math.random() * 9,
        h: 3 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        opacity: 1,
      };
    });
  }, [type]);

  useEffect(() => {
    if (!active) return;
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;

    const parts = spawn();
    const t0 = performance.now();

    const frame = (now: number) => {
      const elapsed = now - t0;
      if (elapsed > 3500) {
        ctx.clearRect(0, 0, cvs.width, cvs.height);
        return;
      }
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.vx *= 0.99;
        p.rot += p.rotV;
        p.opacity = Math.max(0, 1 - elapsed / 3000);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      animRef.current = requestAnimationFrame(frame);
    };

    animRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animRef.current);
  }, [active, spawn]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 9999 }}
    />
  );
}
