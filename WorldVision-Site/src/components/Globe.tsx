"use client";

import { useEffect, useRef } from "react";
import { geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { WORLD } from "@/lib/world";

/** Вращающийся глобус на canvas. Золотым подсвечены страны-участницы. */
export default function Globe({ active = [], size = 440 }: { active?: string[]; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(new Set(active));
  activeRef.current = new Set(active);

  useEffect(() => {
    const canvas = ref.current!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    const proj = geoOrthographic().fitSize([size - 16, size - 16], { type: "Sphere" } as GeoPermissibleObjects).translate([size / 2, size / 2]);
    const path = geoPath(proj, ctx);
    const grat = geoGraticule10();
    let rot = 20;
    let raf = 0;
    let last = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (ts: number) => {
      raf = requestAnimationFrame(draw);
      if (ts - last < 33) return;
      last = ts;
      if (!reduce) rot += 0.35;
      proj.rotate([rot, -18]);
      ctx.clearRect(0, 0, size, size);
      // атмосфера
      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.4, size / 2, size / 2, size * 0.52);
      g.addColorStop(0, "rgba(255,215,0,0.25)");
      g.addColorStop(1, "rgba(255,215,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      ctx.beginPath();
      path({ type: "Sphere" } as GeoPermissibleObjects);
      const ocean = ctx.createLinearGradient(0, 0, size, size);
      ocean.addColorStop(0, "#2740c4");
      ocean.addColorStop(1, "#0b1166");
      ctx.fillStyle = ocean;
      ctx.fill();
      ctx.beginPath();
      path(grat as GeoPermissibleObjects);
      ctx.strokeStyle = "rgba(255,255,255,0.10)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
      for (const { f, code } of WORLD) {
        ctx.beginPath();
        path(f as unknown as GeoPermissibleObjects);
        const on = code && activeRef.current.has(code);
        ctx.fillStyle = on ? "#ffd700" : "rgba(255,255,255,0.78)";
        ctx.fill();
        ctx.strokeStyle = "rgba(13,18,87,0.6)";
        ctx.lineWidth = 0.4;
        ctx.stroke();
      }
      ctx.beginPath();
      path({ type: "Sphere" } as GeoPermissibleObjects);
      ctx.strokeStyle = "rgba(255,215,0,0.7)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return <canvas ref={ref} style={{ width: size, height: size, maxWidth: "100%" }} aria-label="Rotating globe" role="img" />;
}
