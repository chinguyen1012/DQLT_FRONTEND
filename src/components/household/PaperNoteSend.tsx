import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { AnimatePresence, motion } from 'framer-motion';
import { Send } from 'lucide-react';
import { KeyboardEvent, useEffect, useRef, useState } from 'react';

type Phase = 'idle' | 'sheet' | 'fold' | 'fly' | 'sent';

const TRAIL = 'M36 124 C 78 28, 176 18, 268 74';

export default function PaperNoteSend({
  value,
  onChange,
  sent,
  onSent,
  onCommit,
  savedHint,
}: {
  value: string;
  onChange: (value: string) => void;
  sent: boolean;
  onSent: (sent: boolean) => void;
  onCommit?: (note: string) => Promise<void> | void;
  savedHint?: string;
}) {
  const budget = useMotionBudget();
  const [phase, setPhase] = useState<Phase>(sent ? 'sent' : 'idle');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const animate = canAnimate(budget);

  useEffect(() => {
    if (phase === 'sheet' || phase === 'fold' || phase === 'fly') return;
    setPhase(sent ? 'sent' : 'idle');
  }, [sent, phase]);

  const finish = async () => {
    try {
      setSaving(true);
      setError('');
      await onCommit?.(value.trim());
      setPhase('sent');
      onSent(true);
    } catch {
      setError('Không lưu được ghi chú');
      setPhase('idle');
      onSent(false);
    } finally {
      setSaving(false);
    }
  };

  const send = () => {
    if (!value.trim() || phase === 'sheet' || phase === 'fold' || phase === 'fly' || saving) return;
    if (!animate) {
      void finish();
      return;
    }
    setPhase('sheet');
    window.setTimeout(() => setPhase('fold'), 700);
    window.setTimeout(() => setPhase('fly'), 1400);
    window.setTimeout(() => {
      void finish();
    }, 3000);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      send();
    }
  };

  return (
    <div className="relative min-h-[168px]">
      <AnimatePresence mode="wait">
        {phase === 'idle' ? (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-[22px] border border-zinc-200 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-white/5"
          >
            <textarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Viết ghi chú cho hộ này…"
              rows={4}
              className="w-full resize-none bg-transparent text-base leading-6 text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-zinc-400">Ctrl Enter để gửi</p>
              <button
                type="button"
                onClick={send}
                disabled={!value.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3b82f6] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2563eb] disabled:opacity-50"
              >
                Gửi
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
            {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
          </motion.div>
        ) : null}

        {phase === 'sheet' || phase === 'fold' ? (
          <motion.div
            key="sheet"
            className="mx-auto w-[78%] origin-top rounded-sm bg-[#f8fafc] p-4 text-sm leading-6 text-zinc-700 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.45)] dark:bg-[#e8eef5] dark:text-zinc-800"
            initial={{ opacity: 0, y: 16, rotateX: 0 }}
            animate={
              phase === 'fold'
                ? { opacity: 1, y: 0, scale: 0.42, rotate: 18, borderRadius: 8 }
                : { opacity: 1, y: 0, scale: 1, rotate: 0 }
            }
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{
              backgroundImage:
                'linear-gradient(#f8fafc, #f8fafc), repeating-linear-gradient(transparent, transparent 23px, #dbe4ee 24px)',
              border: '1px dashed #cbd5e1',
            }}
          >
            <p className="line-clamp-6 whitespace-pre-wrap">{value}</p>
          </motion.div>
        ) : null}

        {phase === 'fly' ? <FlightScene key="fly" /> : null}

        {phase === 'sent' ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[22px] border border-zinc-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold">
                {saving ? 'Đang lưu ghi chú...' : onCommit ? 'Đã lưu ghi chú' : 'Đã gắn ghi chú'}
              </p>
              <p className="text-xs text-zinc-400">
                {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">{value}</p>
            <p className="mt-2 text-xs text-zinc-400">
              {savedHint || 'Ghi chú đã được lưu vào hồ sơ hộ.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="rounded-xl bg-[#3b82f6] px-3 py-2 text-sm font-semibold text-white"
                onClick={() => {
                  onChange('');
                  onSent(false);
                  setPhase('idle');
                }}
              >
                Viết ghi chú khác
              </button>
              <button
                type="button"
                className="rounded-xl bg-zinc-100 px-3 py-2 text-sm font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-100"
                onClick={() => {
                  onSent(false);
                  setPhase('idle');
                }}
              >
                Sửa và gửi lại
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FlightScene() {
  const pathRef = useRef<SVGPathElement | null>(null);
  const trailRef = useRef<SVGPathElement | null>(null);
  const planeRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const path = pathRef.current;
    const trail = trailRef.current;
    const plane = planeRef.current;
    if (!path || !trail || !plane) return;

    const length = path.getTotalLength();
    trail.style.strokeDasharray = `${length}`;
    trail.style.strokeDashoffset = `${length}`;

    const started = performance.now();
    const duration = 1400;
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const distance = eased * length;
      const point = path.getPointAtLength(distance);
      const ahead = path.getPointAtLength(Math.min(length, distance + 1.2));
      const angle = (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;
      plane.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
      trail.style.strokeDashoffset = `${length * (1 - eased)}`;
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <motion.div key="fly" className="relative h-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <svg className="h-full w-full" viewBox="0 0 320 160" fill="none">
        <path ref={pathRef} d={TRAIL} stroke="transparent" strokeWidth="3" />
        <path
          ref={trailRef}
          d={TRAIL}
          stroke="#60a5fa"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <g ref={planeRef}>
          <g transform="translate(-18 -12)">
            <path d="M2 12 L34 2 L20 22 L16 14 Z" fill="#f8fafc" stroke="#93c5fd" />
            <path d="M16 14 L34 2 L20 16 Z" fill="#dbeafe" />
          </g>
        </g>
      </svg>
    </motion.div>
  );
}
