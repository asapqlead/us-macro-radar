"use client";

import { useEffect, useRef } from "react";

// Sample a twisted loop in 3D. Most dots hug the surface, with a sparse
// scattering of free particles around its silhouette.
function createCloud() {
  let seed = 27;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const { sin, cos, PI } = Math;
  return Array.from({ length: 10600 }, (_, i) => {
    const u = random() * 2 * PI;
    const v = random() * 2 * PI;
    const dust = i % 4 === 0;
    const spread = dust ? 4 * random() ** 2 : 0.04;
    const radius = 0.58 + 0.28 * sin(3 * u + 1) + spread;
    const ring = 1.55 + 0.56 * cos(3 * u) + radius * cos(v);
    return {
      x: ring * cos(2 * u) + spread * (random() - 0.5),
      y: ring * sin(2 * u) + spread * (random() - 0.5),
      z: 1.1 * sin(3 * u) + radius * sin(v),
      phase: u * 3,
      size: 0.8 + random() * 0.85,
      drift: dust ? 0.35 : 0.06,
    };
  });
}

export function RegimeParticles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const card = canvas?.parentElement;
    if (!canvas || !ctx || !card) return;

    const points = createCloud();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let previous = 0;
    let time = 0;
    let target: { x: number; y: number } | null = null;
    let pointerX = 0;
    let pointerY = 0;
    let strength = 0;
    let pulse: { x: number; y: number; start: number } | null = null;

    // The canvas stays transparent to clicks. Track only the illustrated
    // portion of the card so links, text selection and scrolling stay native.
    const track = (event: PointerEvent) => {
      if (!event.isPrimary || motion.matches) return;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (x < bounds.width * 0.6 || x > bounds.width || y < 0 || y > bounds.height ||
          (event.target instanceof Element && event.target.closest("a, button"))) {
        target = null;
        return;
      }
      if (strength < 0.01) {
        pointerX = x;
        pointerY = y;
      }
      target = { x, y };
      if (event.type === "pointerdown" && event.button === 0) {
        pulse = { x, y, start: time };
      }
    };
    const release = (event: PointerEvent) => {
      if (event.isPrimary && (event.type !== "pointerup" || event.pointerType !== "mouse")) {
        target = null;
      }
    };

    const draw = () => {
      const { sin, cos, min } = Math;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const scale = min(width * 0.075, height * 0.145);
      if (!scale) return;
      const cx = width * 0.815;
      const cy = height * 0.5;
      const angle = time * 0.16 + 0.4 + strength * (pointerX - cx) / scale * 0.14;
      const tilt = 0.72 + 0.38 * sin(time * 0.26) + strength * (pointerY - cy) / scale * 0.12;
      const radius = scale * 1.6;
      const progress = pulse ? (time - pulse.start) / 0.85 : 1;
      if (progress >= 1) pulse = null;
      const ca = cos(angle), sa = sin(angle);
      const ct = cos(tilt), st = sin(tilt);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "#80f5d7";
      // Keep the smaller mobile projection from saturating to solid white.
      const count = Math.round(points.length * min(1, (scale / 39) ** 2));
      for (let i = 0; i < count; i++) {
        const point = points[i];
        const wave = point.drift * sin(point.phase + time * 0.7);
        const x = point.x * ca - point.y * sa;
        const y = point.x * sa + point.y * ca;
        const z = point.z + wave;
        const depth = y * st + z * ct;
        const perspective = 1 + depth * 0.08;
        let px = cx + (x + wave) * scale * perspective;
        let py = cy + (y * ct - z * st) * scale * perspective;
        let light = 0;
        if (strength > 0.01) {
          const dx = px - pointerX;
          const dy = py - pointerY;
          const falloff = Math.max(0, 1 - (dx * dx + dy * dy) / (radius * radius));
          const push = strength * falloff ** 3;
          px += dx * push;
          py += dy * push;
          light = 0.32 * strength * falloff;
        }
        if (pulse) {
          const dx = px - pulse.x;
          const dy = py - pulse.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const offset = distance / scale - progress * 6;
          const ring = Math.max(0, 1 - offset * offset) ** 2 * (1 - progress);
          const push = ring * scale * 0.65 / Math.max(distance, 1);
          px += dx * push;
          py += dy * push;
          light += ring * 0.55;
        }
        const size = point.size * perspective;
        ctx.globalAlpha = min(0.98, Math.max(0.15, 0.59 + depth * 0.17 + light));
        ctx.fillRect(px, py, size, size);
      }
    };

    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      const fps = target || pulse || strength > 0.01 ? 60 : 30;
      if (now - previous < 1000 / fps - 1) return;
      const dt = previous ? Math.min(now - previous, 64) / 1000 : 0;
      time += dt;
      const follow = 1 - Math.exp(-dt * 18);
      if (target) {
        pointerX += (target.x - pointerX) * follow;
        pointerY += (target.y - pointerY) * follow;
      }
      strength += ((target ? 1 : 0) - strength) * follow;
      previous = now;
      draw();
    }

    function syncMotion() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !motion.matches && !document.hidden) {
        frame = requestAnimationFrame(animate);
      } else {
        target = pulse = null;
        strength = 0;
        if (visible && motion.matches) draw();
      }
    }

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    });
    resize.observe(canvas);
    viewport.observe(canvas);
    card.addEventListener("pointermove", track);
    card.addEventListener("pointerdown", track);
    card.addEventListener("pointerleave", release);
    card.addEventListener("pointercancel", release);
    card.addEventListener("pointerup", release);
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncMotion);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      viewport.disconnect();
      card.removeEventListener("pointermove", track);
      card.removeEventListener("pointerdown", track);
      card.removeEventListener("pointerleave", release);
      card.removeEventListener("pointercancel", release);
      card.removeEventListener("pointerup", release);
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncMotion);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="regime-particles" />;
}
