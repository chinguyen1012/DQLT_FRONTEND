import { AnimatedNumber } from '@/components/motion/MotionBits';
import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';

const EASE = [0.22, 1, 0.36, 1] as const;

export type MonthPoint = { key: string; label: string; hoDan: number; nhanKhau: number; danQuan?: number };
export type DayPoint = { day: number; label: string; now: number; prev: number };
export type NamedCount = { name?: string; label?: string; count?: number; hoDan?: number; nhanKhau?: number };

export function TrendChart({ daily }: { daily: DayPoint[] }) {
  const budget = useMotionBudget();
  const animate = canAnimate(budget);
  const [hover, setHover] = useState<number | null>(null);
  const width = 640;
  const height = 240;
  const pad = { l: 28, r: 8, t: 12, b: 24 };
  const max = Math.max(1, ...daily.map((item) => Math.max(item.now, item.prev)));
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const x = (index: number) => pad.l + (daily.length <= 1 ? innerW / 2 : (index / (daily.length - 1)) * innerW);
  const y = (value: number) => pad.t + (1 - value / max) * innerH;
  const line = (key: 'now' | 'prev') =>
    daily.map((item, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(item[key]).toFixed(1)}`).join('');
  const area = daily.length
    ? `${line('now')}L${x(daily.length - 1)},${y(0)}L${x(0)},${y(0)}Z`
    : '';
  const total = daily.reduce((sum, item) => sum + item.now, 0);
  const prevTotal = daily.reduce((sum, item) => sum + item.prev, 0);
  const point = hover != null ? daily[hover] : null;

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-[26px] font-semibold tracking-tight">
          <AnimatedNumber value={total} />
        </p>
        <span className="text-sm text-zinc-500">hộ mới trong 30 ngày</span>
        <Delta now={total} prev={prevTotal} />
      </div>
      <div className="relative mt-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[240px] w-full"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const ratio = (event.clientX - rect.left) / rect.width;
            const index = Math.round(ratio * (daily.length - 1));
            setHover(Math.max(0, Math.min(daily.length - 1, index)));
          }}
        >
          {[0, 0.5, 1].map((tick) => {
            const value = Math.round(max * tick);
            return (
              <g key={tick}>
                <line x1={pad.l} x2={width - pad.r} y1={y(value)} y2={y(value)} className="stroke-zinc-200 dark:stroke-white/10" strokeDasharray={tick ? '3 4' : undefined} />
                <text x={pad.l - 6} y={y(value)} dy="0.32em" textAnchor="end" className="fill-zinc-400 text-[10px]">
                  {value}
                </text>
              </g>
            );
          })}
          {daily.map((item, index) =>
            index % 6 === 0 || index === daily.length - 1 ? (
              <text key={item.label} x={x(index)} y={height - 6} textAnchor="middle" className="fill-zinc-400 text-[10px]">
                {item.label}
              </text>
            ) : null,
          )}
          <path d={line('prev')} fill="none" strokeWidth="1.5" strokeDasharray="4 4" className="stroke-zinc-400/70" />
          <path d={area} fill="url(#dqlt-trend)" />
          <motion.path
            d={line('now')}
            fill="none"
            stroke="#146c3a"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={animate ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: EASE }}
          />
          <defs>
            <linearGradient id="dqlt-trend" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#22c55e" stopOpacity="0.22" />
              <stop offset="1" stopColor="#22c55e" stopOpacity="0" />
            </linearGradient>
          </defs>
          {hover != null && point ? (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} className="stroke-zinc-400/50" />
              <circle cx={x(hover)} cy={y(point.prev)} r="3.5" className="fill-white stroke-zinc-400 dark:fill-[#102018]" strokeWidth="1.5" />
              <circle cx={x(hover)} cy={y(point.now)} r="4.5" fill="#146c3a" className="stroke-white dark:stroke-[#102018]" strokeWidth="2" />
            </g>
          ) : null}
        </svg>
        {hover != null && point ? (
          <div className="pointer-events-none absolute top-2 right-2 rounded-xl bg-white/95 px-3 py-2 text-xs shadow-lg ring-1 ring-black/5 dark:bg-[#102018] dark:ring-white/10">
            <p className="font-semibold">{point.label}</p>
            <p className="mt-1 text-zinc-500">Kỳ này: {point.now} hộ</p>
            <p className="text-zinc-500">30 ngày trước: {point.prev} hộ</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function MonthBars({ monthly }: { monthly: MonthPoint[] }) {
  const budget = useMotionBudget();
  const animate = canAnimate(budget);
  const [hover, setHover] = useState<number | null>(null);
  const showDanQuan = monthly.some((item) => item.danQuan != null);
  const max = Math.max(
    1,
    ...monthly.flatMap((item) => [item.hoDan, item.nhanKhau, item.danQuan || 0]),
  );
  const total = monthly.reduce((sum, item) => sum + item.hoDan, 0);

  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[26px] font-semibold tracking-tight">
          <AnimatedNumber value={total} />
          <span className="ml-1.5 text-sm font-normal text-zinc-500"> hộ / 6 tháng</span>
        </p>
      </div>
      <div className="mt-5 grid grid-cols-6 gap-2" onMouseLeave={() => setHover(null)}>
        {monthly.map((item, index) => (
          <div key={item.key} className="relative flex flex-col items-center gap-1.5" onMouseEnter={() => setHover(index)}>
            <div className={`flex h-[168px] items-end gap-1 ${hover != null && hover !== index ? 'opacity-40' : ''}`}>
              {[
                { value: item.hoDan, color: 'bg-[#146c3a]' },
                { value: item.nhanKhau, color: 'bg-[#4ade80]' },
                ...(showDanQuan ? [{ value: item.danQuan || 0, color: 'bg-[#86efac]' }] : []),
              ].map((bar) => (
                <motion.span
                  key={bar.color}
                  className={`w-2.5 origin-bottom rounded-t-[5px] rounded-b-[2px] ${bar.color}`}
                  style={{ height: `${Math.max(bar.value ? 8 : 2, (bar.value / max) * 100)}%` }}
                  initial={animate ? { scaleY: 0 } : false}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.7, delay: index * 0.06, ease: EASE }}
                />
              ))}
            </div>
            <span className="text-[10px] text-zinc-500">{item.label}</span>
            {hover === index ? (
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 w-32 rounded-lg bg-white p-2 text-[11px] shadow-lg ring-1 ring-black/5 dark:bg-[#102018] dark:ring-white/10">
                <p className="mb-1 font-medium">{item.label}</p>
                <p className="flex justify-between text-zinc-500"><span>Hộ dân</span><span>{item.hoDan}</span></p>
                <p className="flex justify-between text-zinc-500"><span>Nhân khẩu</span><span>{item.nhanKhau}</span></p>
                {showDanQuan ? (
                  <p className="flex justify-between text-zinc-500"><span>Dân quân</span><span>{item.danQuan || 0}</span></p>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-zinc-500">
        <Legend color="#146c3a" label="Hộ dân" />
        <Legend color="#4ade80" label="Nhân khẩu" />
        {showDanQuan ? <Legend color="#86efac" label="Dân quân" /> : null}
      </div>
    </div>
  );
}

export function MeterList({
  items,
}: {
  items: { label: string; value: number; total: number }[];
}) {
  const budget = useMotionBudget();
  const animate = canAnimate(budget);
  return (
    <div className="space-y-4">
      {items.map((item, index) => {
        const pct = item.total ? Math.round((item.value / item.total) * 100) : 0;
        return (
          <div key={item.label}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span>{item.label}</span>
              <span className="font-semibold tabular-nums">
                {item.value}/{item.total} · {pct}%
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-white/10">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#86efac] to-[#146c3a]"
                initial={animate ? { width: 0 } : false}
                animate={{ width: `${pct}%` }}
                transition={{ delay: index * 0.06, duration: 0.7, ease: EASE }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function FunnelList({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  const budget = useMotionBudget();
  const animate = canAnimate(budget);
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span>{item.label}</span>
            <span className="font-semibold tabular-nums">{item.value}</span>
          </div>
          <div className="h-8 overflow-hidden rounded-xl bg-zinc-100 dark:bg-white/5">
            <motion.div
              className="h-full rounded-xl bg-[#146c3a]/90"
              initial={animate ? { width: 0 } : false}
              animate={{ width: `${Math.max(item.value ? 18 : 0, (item.value / max) * 100)}%` }}
              transition={{ delay: index * 0.08, duration: 0.7, ease: EASE }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShareBars({
  items,
  valueKey = 'count',
}: {
  items: NamedCount[];
  valueKey?: 'count' | 'hoDan';
}) {
  const rows = useMemo(
    () =>
      items.map((item) => ({
        label: item.label || item.name || '—',
        value: valueKey === 'hoDan' ? item.hoDan || 0 : item.count || 0,
        extra: item.nhanKhau,
      })),
    [items, valueKey],
  );
  const max = Math.max(1, ...rows.map((item) => item.value));
  const budget = useMotionBudget();
  const animate = canAnimate(budget);

  if (rows.length === 0) {
    return <p className="text-sm text-zinc-500">Chưa có dữ liệu để thống kê.</p>;
  }

  return (
    <div className="space-y-3">
      {rows.map((item, index) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium">{item.label}</span>
            <span className="text-zinc-500">
              {item.value}
              {item.extra != null ? ` · ${item.extra} nhân khẩu` : ''}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#bbf7d0] via-[#4ade80] to-[#166534]"
              initial={animate ? { width: 0 } : false}
              animate={{ width: `${Math.max(item.value ? 8 : 0, (item.value / max) * 100)}%` }}
              transition={{ delay: index * 0.05, duration: 0.65, ease: EASE }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-[3px]" style={{ background: color }} />
      {label}
    </span>
  );
}

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev && !now) return <span className="text-xs text-zinc-400">Chưa có hộ mới</span>;
  if (!prev) return <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">Mới phát sinh</span>;
  const delta = ((now - prev) / prev) * 100;
  const up = delta >= 0;
  return (
    <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${up ? 'bg-emerald-500/10 text-emerald-700' : 'bg-rose-500/10 text-rose-600'}`}>
      {up ? '+' : ''}
      {delta.toFixed(1)}% so với 30 ngày trước
    </span>
  );
}
