import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { AnimatePresence, motion } from 'framer-motion';
import { Send } from 'lucide-react';
import { KeyboardEvent, useEffect, useState } from 'react';

type Phase = 'idle' | 'sheet' | 'fold' | 'fly' | 'sent';

export default function PaperNoteSend({
  value,
  onChange,
  sent,
  onSent,
}: {
  value: string;
  onChange: (value: string) => void;
  sent: boolean;
  onSent: (sent: boolean) => void;
}) {
  const budget = useMotionBudget();
  const [phase, setPhase] = useState<Phase>(sent ? 'sent' : 'idle');
  const animate = canAnimate(budget);

  useEffect(() => {
    if (phase === 'sheet' || phase === 'fold' || phase === 'fly') return;
    setPhase(sent ? 'sent' : 'idle');
  }, [sent, phase]);

  const send = () => {
    if (!value.trim() || phase === 'sheet' || phase === 'fold' || phase === 'fly') return;
    if (!animate) {
      setPhase('sent');
      onSent(true);
      return;
    }
    setPhase('sheet');
    window.setTimeout(() => setPhase('fold'), 700);
    window.setTimeout(() => setPhase('fly'), 1400);
    window.setTimeout(() => {
      setPhase('sent');
      onSent(true);
    }, 2600);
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
              className="w-full resize-none bg-transparent text-sm leading-6 text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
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

        {phase === 'fly' ? (
          <motion.div key="fly" className="relative h-40">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 160" fill="none">
              <motion.path
                d="M40 120 C 80 20, 180 20, 250 78"
                stroke="#93c5fd"
                strokeWidth="3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.05, ease: 'easeInOut' }}
              />
            </svg>
            <motion.div
              className="absolute left-6 top-20"
              initial={{ x: 0, y: 0, rotate: -18, scale: 0.7 }}
              animate={{ x: 210, y: -36, rotate: 12, scale: 1 }}
              transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            >
              <PaperPlane />
            </motion.div>
          </motion.div>
        ) : null}

        {phase === 'sent' ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[22px] border border-zinc-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold">Đã gắn vào hồ sơ hộ</p>
              <p className="text-xs text-zinc-400">
                {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">{value}</p>
            <p className="mt-2 text-xs text-zinc-400">
              Ghi chú sẽ được lưu cùng hộ dân khi bấm Lưu hộ dân.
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

function PaperPlane() {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden>
      <path d="M4 26 L50 6 L30 48 L24 30 Z" fill="#f8fafc" stroke="#cbd5e1" />
      <path d="M24 30 L50 6 L30 28 Z" fill="#e2e8f0" />
    </svg>
  );
}
