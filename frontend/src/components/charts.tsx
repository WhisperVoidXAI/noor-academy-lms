"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTheme } from "@/lib/providers";

function useColors() {
  const { dark } = useTheme();
  return { grid: dark ? "#252a4a" : "#eceef5", text: dark ? "#94a3c4" : "#64748b", tooltipBg: dark ? "#12152a" : "#ffffff", border: dark ? "#252a4a" : "#e6e8f0" };
}

const tooltipStyle = (c: ReturnType<typeof useColors>) => ({
  contentStyle: { background: c.tooltipBg, border: `1px solid ${c.border}`, borderRadius: 14, boxShadow: "0 10px 30px -12px rgb(0 0 0 / 0.25)", fontSize: 12 },
  cursor: { fill: "rgb(99 102 241 / 0.06)" },
});

export function ActivityBars({ data, unit }: { data: { label: string; value: number }[]; unit: string }) {
  const c = useColors();
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" /><stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={c.grid} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: c.text, fontSize: 12 }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: c.text, fontSize: 12 }} allowDecimals={false} />
        <Tooltip {...tooltipStyle(c)} formatter={(v) => [`${v} ${unit}`, ""]} />
        <Bar dataKey="value" fill="url(#barFill)" radius={[8, 8, 8, 8]} maxBarSize={34} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendArea({ data, series }: { data: Record<string, string | number>[]; series: { key: string; name: string; color: string }[] }) {
  const c = useColors();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.35} /><stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} stroke={c.grid} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: c.text, fontSize: 12 }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: c.text, fontSize: 12 }} allowDecimals={false} />
        <Tooltip {...tooltipStyle(c)} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: c.text }} />
        {series.map((s) => (
          <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.5} fill={`url(#fill-${s.key})`} />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SimpleBars({ data, color = "#6366f1", height = 240 }: { data: { label: string; value: number }[]; color?: string; height?: number }) {
  const c = useColors();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={c.grid} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: c.text, fontSize: 11 }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: c.text, fontSize: 12 }} allowDecimals={false} />
        <Tooltip {...tooltipStyle(c)} />
        <Bar dataKey="value" fill={color} radius={[8, 8, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  );
}
