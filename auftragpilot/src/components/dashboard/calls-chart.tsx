"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { OUTCOME_COLORS, SINGLE_SERIES_COLOR } from "@/config/chart-colors";
import { dayLabel } from "@/lib/dates";
import type { DailyPoint } from "@/server/queries/dashboard";

const SERIES = [
  { key: "answered", label: "Angenommen", color: OUTCOME_COLORS.answered },
  { key: "voicemail", label: "Mailbox", color: OUTCOME_COLORS.voicemail },
  { key: "missed", label: "Verpasst", color: OUTCOME_COLORS.missed },
] as const;

const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
} as const;

type TooltipEntry = { name?: string; value?: number; color?: string };

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipEntry[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-white/90 px-3.5 py-2.5 text-[13px] shadow-float backdrop-blur-xl">
      <p className="mb-1 font-medium">{label ? dayLabel(label) : ""}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-sm" style={{ background: p.color }} />
          <span className="flex-1">{p.name}</span>
          <span className="font-medium text-foreground tabular">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function CallsChart({ data }: { data: DailyPoint[] }) {
  const total = data.reduce((s, d) => s + d.answered + d.missed + d.voicemail, 0);
  return (
    <div>
      <div className="h-64" role="img" aria-label={`Anrufe pro Tag, insgesamt ${total}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="rgba(0,0,0,0.06)" strokeDasharray="0" />
            <XAxis dataKey="day" tickFormatter={dayLabel} {...axisProps} interval="preserveStartEnd" minTickGap={16} />
            <YAxis allowDecimals={false} {...axisProps} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,0,0,0.035)", radius: 8 }} />
            <Legend
              iconType="circle"
              iconSize={10}
              wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)", paddingTop: 8 }}
              formatter={(value: string) => <span style={{ color: "var(--muted-foreground)" }}>{value}</span>}
            />
            {SERIES.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="calls"
                fill={s.color}
                stroke="var(--card)"
                strokeWidth={2}
                radius={i === SERIES.length - 1 ? [6, 6, 0, 0] : 0}
                maxBarSize={36}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartTable data={data} />
    </div>
  );
}

export function LeadsChart({ data }: { data: DailyPoint[] }) {
  return (
    <div className="h-48" role="img" aria-label="Neue Leads pro Tag">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="rgba(0,0,0,0.06)" strokeDasharray="0" />
          <XAxis dataKey="day" tickFormatter={dayLabel} {...axisProps} interval="preserveStartEnd" minTickGap={16} />
          <YAxis allowDecimals={false} {...axisProps} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,0,0,0.035)", radius: 8 }} />
          <Bar dataKey="leads" name="Neue Leads" fill={SINGLE_SERIES_COLOR} radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartTable({ data }: { data: DailyPoint[] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-[13px] text-primary hover:underline">Als Tabelle anzeigen</summary>
      <div className="mt-2 max-h-56 overflow-auto rounded-xl bg-black/[0.03]">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-[#ececf0]">
            <tr>
              <th className="px-2 py-1.5 text-left font-medium">Tag</th>
              {SERIES.map((s) => (
                <th key={s.key} className="px-2 py-1.5 text-right font-medium">
                  {s.label}
                </th>
              ))}
              <th className="px-2 py-1.5 text-right font-medium">Leads</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.day} className="border-t">
                <td className="px-2 py-1">{dayLabel(d.day)}</td>
                <td className="px-2 py-1 text-right tabular">{d.answered}</td>
                <td className="px-2 py-1 text-right tabular">{d.voicemail}</td>
                <td className="px-2 py-1 text-right tabular">{d.missed}</td>
                <td className="px-2 py-1 text-right tabular">{d.leads}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
