import { useEffect, useMemo, useRef, useState } from "react";
import type { UIExperienceSettings } from "./lib/ui-experience.mjs";
export type { ParticleMorphShape } from "./lib/particle-morph.mjs";
import {
  buildParticleMorphPoints, PARTICLE_MORPH_QUALITY_COUNTS,
  type ParticleMorphShape
} from "./lib/particle-morph.mjs";

type Props = { quality: UIExperienceSettings["vfxQuality"]; reducedMotion: boolean; shape: ParticleMorphShape };
type Particle = { x: number; y: number };

export default function ParticleMorphField({ quality, reducedMotion, shape }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<(() => void) | null>(null);
  const count = PARTICLE_MORPH_QUALITY_COUNTS[quality];
  const targets = useMemo(() => buildParticleMorphPoints(count, shape), [count, shape]);
  const targetRef = useRef(targets);
  const [systemReducedMotion, setSystemReducedMotion] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const shouldReduceMotion = reducedMotion || systemReducedMotion;

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReducedMotion(query.matches);
    update();
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", update);
      return () => query.removeEventListener("change", update);
    }
    query.addListener(update);
    return () => query.removeListener(update);
  }, []);

  useEffect(() => {
    targetRef.current = targets;
    if (shouldReduceMotion) drawRef.current?.();
  }, [targets, shouldReduceMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;
    let width = 1, height = 1, raf = 0, lastFrame = 0, visible = true, alive = true;
    const particles: Particle[] = buildParticleMorphPoints(count, "orbit").map(point => ({ ...point }));
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--ax-ui-accent").trim() || "#3b9189";

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, quality === "high" ? 1.5 : 1.15);
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const draw = (now = performance.now()) => {
      raf = 0;
      if (!alive || !visible || document.hidden) return;
      const delta = lastFrame ? Math.min(0.04, Math.max(0.001, (now - lastFrame) / 1000)) : 0.016;
      lastFrame = now;
      context.clearRect(0, 0, width, height);
      const scale = Math.min(width, height) * 0.39;
      const points: Array<{ x: number; y: number }> = [];
      const targetPoints = targetRef.current;
      for (let index = 0; index < particles.length; index++) {
        const particle = particles[index], target = targetPoints[index] || { x: 0, y: 0 };
        if (shouldReduceMotion) { particle.x = target.x; particle.y = target.y; }
        else {
          const blend = 1 - Math.pow(0.001, delta);
          particle.x += (target.x - particle.x) * blend;
          particle.y += (target.y - particle.y) * blend;
        }
        points.push({ x: width / 2 + particle.x * scale, y: height / 2 + particle.y * scale });
      }
      context.strokeStyle = accent; context.lineWidth = 0.8;
      const linkDistance = Math.min(width, height) * 0.29;
      const linkDistanceSquared = linkDistance * linkDistance;
      for (let first = 0; first < points.length; first++) for (let second = first + 1; second < points.length; second++) {
        const dx = points[first].x - points[second].x, dy = points[first].y - points[second].y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared >= linkDistanceSquared) continue;
        context.globalAlpha = (1 - distanceSquared / linkDistanceSquared) * 0.2;
        context.beginPath(); context.moveTo(points[first].x, points[first].y); context.lineTo(points[second].x, points[second].y); context.stroke();
      }
      for (let index = 0; index < points.length; index++) {
        context.globalAlpha = 0.5 + ((index % 4) * 0.12);
        context.fillStyle = accent; context.beginPath();
        context.arc(points[index].x, points[index].y, 1.25 + (index % 3) * 0.25, 0, Math.PI * 2); context.fill();
      }
      context.globalAlpha = 1;
      if (!shouldReduceMotion) raf = requestAnimationFrame(draw);
    };
    const start = () => { if (!raf && alive && visible && !document.hidden) { lastFrame = 0; raf = requestAnimationFrame(draw); } };

    drawRef.current = draw;
    targetRef.current = targets;
    resize();
    if (shouldReduceMotion) draw(); else start();

    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { resize(); if (shouldReduceMotion) draw(); }) : null;
    resizeObserver?.observe(canvas);
    const intersectionObserver = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); if (visible) { if (shouldReduceMotion) draw(); else start(); } else stop(); }, { rootMargin: "80px" })
      : null;
    intersectionObserver?.observe(canvas);
    const visibility = () => { if (document.hidden) stop(); else if (shouldReduceMotion) draw(); else start(); };
    document.addEventListener("visibilitychange", visibility);

    return () => {
      alive = false; stop(); drawRef.current = null;
      resizeObserver?.disconnect(); intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [count, quality, shouldReduceMotion]);

  return <canvas ref={canvasRef} className="axvfx-particle-morph" aria-hidden="true" data-shape={shape} data-reduced-motion={shouldReduceMotion ? "true" : "false"}/>;
}
