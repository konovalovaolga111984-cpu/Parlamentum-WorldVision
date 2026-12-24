"use client";

import { useMemo, useState } from "react";
import { geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { WORLD } from "@/lib/world";
import { useI18n } from "@/components/Providers";
import { flag } from "@/lib/countries";

const W = 960;
const H = 500;

let cache: { d: string; code: string | null; name: string }[] | null = null;
function paths() {
  if (!cache) {
    const proj = geoNaturalEarth1().fitSize([W, H], { type: "Sphere" } as GeoPermissibleObjects);
    const gp = geoPath(proj);
    cache = WORLD.map(({ f, code }) => ({ d: gp(f as unknown as GeoPermissibleObjects) || "", code, name: f.properties.name }));
  }
  return cache;
}

/** Карта мира: active — подсветка стран-участниц; values — тепловая карта (интенсивность). */
export default function WorldMap({
  active,
  values,
  valueLabel = "",
}: {
  active?: string[];
  values?: Record<string, number>;
  valueLabel?: string;
}) {
  const { country } = useI18n();
  const [hover, setHover] = useState<{ code: string | null; name: string } | null>(null);
  const list = useMemo(paths, []);
  const set = useMemo(() => new Set(active ?? []), [active]);
  const max = useMemo(() => Math.max(1, ...Object.values(values ?? {})), [values]);

  const fill = (code: string | null) => {
    if (!code) return "var(--line)";
    if (values) {
      const v = values[code];
      if (!v) return "var(--line)";
      const t = v / max;
      return `color-mix(in srgb, #ff4081 ${Math.round(t * 100)}%, #ffd700)`;
    }
    return set.has(code) ? "#ffd700" : "var(--line)";
  };

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="World map">
        {list.map((p, i) => (
          <path
            key={i}
            d={p.d}
            fill={fill(p.code)}
            stroke="var(--card)"
            strokeWidth={0.5}
            className="transition-colors duration-200 hover:brightness-110"
            style={{ opacity: hover && hover.code === p.code && p.code ? 1 : undefined }}
            onMouseEnter={() => setHover({ code: p.code, name: p.name })}
            onMouseLeave={() => setHover(null)}
            onTouchStart={() => setHover({ code: p.code, name: p.name })}
          />
        ))}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute left-3 top-3 rounded-xl bg-brand px-3 py-1.5 text-sm font-semibold text-white shadow-lg">
          {hover.code ? `${flag(hover.code)} ${country(hover.code)}` : hover.name}
          {hover.code && values?.[hover.code] ? ` · ${values[hover.code]} ${valueLabel}` : ""}
          {hover.code && !values && set.has(hover.code) ? " · участвует" : ""}
        </div>
      )}
    </div>
  );
}
