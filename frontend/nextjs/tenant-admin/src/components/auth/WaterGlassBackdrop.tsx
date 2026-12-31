"use client";

import { useEffect, useRef } from "react";

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  alpha: number;
  drift: number;
}

interface WaveLayer {
  baseYRatio: number;
  amplitude: number;
  wavelength: number;
  speed: number;
  phase: number;
  fillTop: string;
  fillBottom: string;
  crestColor: string;
}

export function emitWaterRipple(x?: number, y?: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("ece:water-ripple", {
      detail: { x, y },
    })
  );
}

export function WaterGlassBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let time = 0;
    let lastMoveAt = 0;

    const ripples: Ripple[] = [];

    const bubbles: Bubble[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.8,
      vy: 0.25 + Math.random() * 0.55,
      alpha: 0.18 + Math.random() * 0.35,
      drift: Math.random() * Math.PI * 2,
    }));

    const waveLayers: WaveLayer[] = [
      {
        baseYRatio: 0.34,
        amplitude: 28,
        wavelength: 0.004,
        speed: 0.015,
        phase: 0.2,
        fillTop: "rgba(56, 189, 248, 0.24)",
        fillBottom: "rgba(8, 145, 178, 0.38)",
        crestColor: "rgba(186, 230, 253, 0.55)",
      },
      {
        baseYRatio: 0.49,
        amplitude: 34,
        wavelength: 0.0054,
        speed: -0.019,
        phase: 1.7,
        fillTop: "rgba(20, 184, 166, 0.32)",
        fillBottom: "rgba(14, 116, 144, 0.52)",
        crestColor: "rgba(153, 246, 228, 0.68)",
      },
      {
        baseYRatio: 0.66,
        amplitude: 32,
        wavelength: 0.0068,
        speed: 0.023,
        phase: 3.1,
        fillTop: "rgba(6, 182, 212, 0.42)",
        fillBottom: "rgba(7, 89, 133, 0.72)",
        crestColor: "rgba(224, 242, 254, 0.75)",
      },
      {
        baseYRatio: 0.82,
        amplitude: 24,
        wavelength: 0.0084,
        speed: -0.027,
        phase: 4.5,
        fillTop: "rgba(14, 165, 233, 0.48)",
        fillBottom: "rgba(3, 37, 65, 0.92)",
        crestColor: "rgba(255, 255, 255, 0.65)",
      },
    ];

    const spawnRipple = (x: number, y: number, maxRadius = 160, speed = 2.2) => {
      if (reducedMotion) return;
      if (ripples.length > 22) ripples.shift();
      ripples.push({ x, y, radius: 6, maxRadius, alpha: 0.5, speed });
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveAt < 90) return;
      lastMoveAt = now;
      spawnRipple(e.clientX, e.clientY, 115, 1.9);
    };

    const handlePointerDown = (e: PointerEvent) => {
      spawnRipple(e.clientX, e.clientY, 200, 2.8);
      setTimeout(() => spawnRipple(e.clientX, e.clientY, 145, 2.2), 90);
    };

    const handleCustomRipple = (e: Event) => {
      const custom = e as CustomEvent<{ x?: number; y?: number }>;
      const x = custom.detail?.x ?? width * 0.65;
      const y = custom.detail?.y ?? height * 0.48;
      spawnRipple(x, y, 220, 2.8);
      setTimeout(() => spawnRipple(x, y, 150, 2.2), 110);
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };

    const drawWave = (layer: WaveLayer, t: number) => {
      const baseY = height * layer.baseYRatio;
      const step = Math.max(10, Math.floor(width / 90));

      ctx.beginPath();
      ctx.moveTo(0, height);

      const points: Array<[number, number]> = [];
      for (let x = 0; x <= width + step; x += step) {
        const primary = Math.sin(x * layer.wavelength + t * layer.speed * 60 + layer.phase);
        const secondary =
          Math.cos(x * layer.wavelength * 1.8 - t * layer.speed * 42 + layer.phase * 1.4) * 0.45;
        const y = baseY + (primary + secondary) * layer.amplitude;
        points.push([x, y]);
        ctx.lineTo(x, y);
      }

      ctx.lineTo(width, height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - layer.amplitude, 0, height);
      grad.addColorStop(0, layer.fillTop);
      grad.addColorStop(1, layer.fillBottom);
      ctx.fillStyle = grad;
      ctx.fill();

      // Luminous seafoam crest line
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const [px, py] = points[i];
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = layer.crestColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Ocean water depth gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#053b54");
      bgGrad.addColorStop(0.38, "#08637e");
      bgGrad.addColorStop(0.72, "#064663");
      bgGrad.addColorStop(1, "#031e30");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Soft sunlit caustic glow at top-center
      const sunGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.08,
        20,
        width * 0.5,
        height * 0.18,
        Math.max(width, height) * 0.65
      );
      sunGlow.addColorStop(0, "rgba(103, 232, 249, 0.28)");
      sunGlow.addColorStop(0.5, "rgba(20, 184, 166, 0.12)");
      sunGlow.addColorStop(1, "rgba(3, 30, 48, 0)");
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      // 3. Multi-layered ocean waves (somodrer dhew)
      for (const layer of waveLayers) {
        drawWave(layer, time);
      }

      // 4. Rising water bubbles / sparkles
      for (const b of bubbles) {
        if (!reducedMotion) {
          b.y -= b.vy;
          b.x += Math.sin(time * 1.5 + b.drift) * 0.25;
          if (b.y < -10) {
            b.y = height + 10;
            b.x = Math.random() * width;
          }
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(186, 230, 253, ${b.alpha})`;
        ctx.fill();
      }

      // 5. Interactive concentric water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += r.speed;
        const progress = r.radius / r.maxRadius;
        const currentAlpha = r.alpha * (1 - progress);
        if (progress >= 1 || currentAlpha <= 0.01) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(165, 243, 252, ${currentAlpha})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (r.radius > 18) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * 0.65, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(94, 234, 212, ${currentAlpha * 0.6})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      if (!reducedMotion) {
        time += 0.016;
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("ece:water-ripple", handleCustomRipple);
    motionQuery.addEventListener("change", handleMotionChange);

    renderFrame();

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("ece:water-ripple", handleCustomRipple);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#053b54]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  );
}
