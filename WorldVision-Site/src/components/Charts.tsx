"use client";

import { useState } from "react";

export const PALETTE = ["#1a237e", "#ffd700", "#ff4081", "#00acc1", "#7cb342", "#fb8c00", "#8e24aa", "#e53935", "#3949ab", "#00897b"];

export function LineChart({
  series,
  labels,
}: {
  series: { name: string; data: number[] }[];
  labels: string[];
}) {
  const [hi, setHi] = useState<number | null>(null);
  const W = 640;
  const H = 280;
  const pad = { l: 40, r: 12, t: 12, b: 28 };
  const max = Math.max(10, ...series.flatMap((s) => s.data));
  const niceMax = Math.ceil(max / 200) * 200;
  const n = Math.max(2, labels.length);
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (n - 1);
  const y = (v: number) => H - pad.b - (v / niceMax) * (H - pad.t - pad.b);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(niceMax * t)} y2={y(niceMax * t)} stroke="var(--line)" />
            <text x={pad.l - 6} y={y(niceMax * t) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">
              {Math.round(niceMax * t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">
            {l}
          </text>
        ))}
        {series.map((s, si) => (
          <polyline
            key={s.name}
            fill="none"
            stroke={PALETTE[si % PALETTE.length]}
            strokeWidth={hi === si ? 4 : 2}
            strokeOpacity={hi === null || hi === si ? 1 : 0.15}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={s.data.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
            style={{ transition: "all .2s" }}
          />
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {series.map((s, si) => (
          <button key={s.name} onMouseEnter={() => setHi(si)} onMouseLeave={() => setHi(null)} onClick={() => setHi(hi === si ? null : si)} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-soft">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[si % PALETTE.length] }} />
            {si + 1}. {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Donut({ data }: { data: { label: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const R = 70;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 200 200" className="h-44 w-44 shrink-0 -rotate-90">
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--line)" strokeWidth="28" />
        {data.map((d, i) => {
          const len = (d.value / total) * C;
          const el = (
            <circle key={d.label} cx="100" cy="100" r={R} fill="none" stroke={PALETTE[(i + 1) % PALETTE.length]} strokeWidth="28" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} />
          );
          offset += len;
          return el;
        })}
      </svg>
      <ul className="w-full space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ background: PALETTE[(i + 1) % PALETTE.length] }} />
            <span className="flex-1">{d.label}</span>
            <b>{Math.round((d.value / total) * 100)}%</b>
            <span className="w-14 text-right text-muted">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-40 items-end gap-1.5">
      {data.map((d) => (
        <div key={d.label} className="group flex flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${d.value}`}>
          <span className="text-[10px] text-muted opacity-0 group-hover:opacity-100">{d.value}</span>
          <div className="w-full rounded-t-md bg-gradient-to-t from-brand to-gold transition-all" style={{ height: `${(d.value / max) * 100}%`, minHeight: 3 }} />
          <span className="text-[9px] text-muted">{d.label.slice(5)}</span>
        </div>
      ))}
    </div>
  );
}
