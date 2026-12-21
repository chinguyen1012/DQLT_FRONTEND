import { AnimatedNumber } from '@/components/motion/MotionBits';
import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { MilitiaCard } from '@/lib/types';
import { motion } from 'framer-motion';

const RING = 2 * Math.PI * 54;

export default function OverviewChart({
  hoDan,
  thanhVien,
  nhanKhau,
  danQuan,
}: {
  hoDan: number;
  thanhVien: number;
  nhanKhau: number;
  danQuan?: MilitiaCard[];
}) {
  const budget = useMotionBudget();
  const animate = canAnimate(budget);
  const total = Math.max(1, hoDan + thanhVien);
  const headShare = hoDan / total;
  const memberShare = thanhVien / total;
  const militia = [...(danQuan || [])]
    .sort((a, b) => b.householdCount - a.householdCount)
    .slice(0, 5);
  const maxHouse = Math.max(1, ...militia.map((item) => item.householdCount));

  return (
    <div className="space-y-5">
      <div className="grid items-center gap-4 sm:grid-cols-[160px_1fr]">
        <div className="relative mx-auto h-40 w-40">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle cx="70" cy="70" r="54" fill="none" stroke="currentColor" className="text-zinc-200 dark:text-white/10" strokeWidth="14" />
            <motion.circle
              cx="70"
              cy="70"
              r="54"
              fill="none"
              stroke="url(#dqlt-ring)"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={RING}
              initial={animate ? { strokeDashoffset: RING } : false}
              animate={{ strokeDashoffset: RING * (1 - headShare) }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.circle
              cx="70"
              cy="70"
              r="54"
              fill="none"
              stroke="#86efac"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${RING * memberShare} ${RING}`}
              strokeDashoffset={-RING * headShare}
              initial={animate ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25, duration: 0.5 }}
            />
            <defs>
              <linearGradient id="dqlt-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4ade80" />
                <stop offset="100%" stopColor="#146c3a" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-2xl font-bold">
                <AnimatedNumber value={nhanKhau} />
              </p>
              <p className="text-[11px] text-zinc-500">nhân khẩu</p>
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <Legend color="#146c3a" label="Chủ hộ" value={hoDan} share={headShare} />
          <Legend color="#86efac" label="Thành viên" value={thanhVien} share={memberShare} />
          <div className="rounded-2xl bg-white/70 px-3 py-2 text-xs text-zinc-500 ring-1 ring-black/5 dark:bg-white/5 dark:text-zinc-400 dark:ring-white/10">
            Trung bình {(nhanKhau / Math.max(1, hoDan)).toFixed(1)} người mỗi hộ
          </div>
        </div>
      </div>

      {militia.length > 0 ? (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">
            Hộ theo dân quân
          </p>
          <div className="space-y-3">
            {militia.map((item, index) => {
              const width = item.householdCount === 0 ? '0%' : `${Math.max(8, (item.householdCount / maxHouse) * 100)}%`;
              return (
                <div key={item._id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-700 dark:text-zinc-200">{item.name}</span>
                    <span className="text-zinc-500">
                      <AnimatedNumber value={item.householdCount} /> hộ
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-zinc-200/70 dark:bg-white/10">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#bbf7d0] via-[#4ade80] to-[#166534]"
                      initial={animate ? { width: 0 } : false}
                      animate={{ width }}
                      transition={{ delay: index * 0.06, type: 'spring', stiffness: 90, damping: 18 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Legend({
  color,
  label,
  value,
  share,
}: {
  color: string;
  label: string;
  value: number;
  share: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white/70 px-3 py-2 ring-1 ring-black/5 dark:bg-white/5 dark:ring-white/10">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        <span className="text-sm">{label}</span>
      </div>
      <p className="text-sm font-semibold">
        <AnimatedNumber value={value} />
        <span className="ml-2 text-xs font-medium text-zinc-400">{Math.round(share * 100)}%</span>
      </p>
    </div>
  );
}
