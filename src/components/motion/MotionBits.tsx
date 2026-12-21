import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { Check, LoaderCircle } from 'lucide-react';
import {
  ButtonHTMLAttributes,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

export function Glass({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-3xl border border-white/55 bg-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_18px_50px_-28px_rgba(8,30,18,0.45)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102018]/70 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_50px_-28px_rgba(0,0,0,0.55)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-2xl bg-zinc-200/80 dark:bg-white/10 ${className}`}
    />
  );
}

export function Typewriter({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const budget = useMotionBudget();
  const [shown, setShown] = useState(canAnimate(budget) ? '' : text);

  useEffect(() => {
    if (!canAnimate(budget)) {
      setShown(text);
      return;
    }
    setShown('');
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setShown(text.slice(0, index));
      if (index >= text.length) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [budget, text]);

  return (
    <span className={className}>
      {shown}
      {canAnimate(budget) && shown.length < text.length ? (
        <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-current align-middle" />
      ) : null}
    </span>
  );
}

export function AnimatedNumber({ value }: { value: number }) {
  const budget = useMotionBudget();
  const motionValue = useMotionValue(0);
  const spring = useSpring(motionValue, { stiffness: 90, damping: 18, mass: 0.6 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!canAnimate(budget)) {
      setDisplay(value);
      return;
    }
    motionValue.set(value);
  }, [budget, motionValue, value]);

  useEffect(() => {
    if (!canAnimate(budget)) return;
    return spring.on('change', (latest) => setDisplay(Math.round(latest)));
  }, [budget, spring]);

  return <span>{display}</span>;
}

export function StatefulButton({
  children,
  loading,
  success,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  success?: boolean;
}) {
  return (
    <button
      {...props}
      className={`relative inline-flex min-h-12 w-full items-center justify-center overflow-hidden rounded-2xl bg-[#1f7a45] px-4 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-70 ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {success ? (
          <motion.span
            key="ok"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2"
          >
            <Check className="h-4 w-4" />
            Đã vào
          </motion.span>
        ) : loading ? (
          <motion.span
            key="load"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="inline-flex items-center gap-2"
          >
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Đang đăng nhập
          </motion.span>
        ) : (
          <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export function CursorSpotlight() {
  const budget = useMotionBudget();
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const sx = useSpring(x, { stiffness: 180, damping: 28 });
  const sy = useSpring(y, { stiffness: 180, damping: 28 });

  useEffect(() => {
    if (!canAnimate(budget) || !budget.pointerFine) return;
    const move = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [budget, x, y]);

  if (!canAnimate(budget) || !budget.pointerFine) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed z-[5] h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(74,222,128,0.18),transparent_68%)] mix-blend-screen"
      style={{ left: sx, top: sy }}
    />
  );
}

export function PageFade({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  const budget = useMotionBudget();
  if (!canAnimate(budget)) return <>{children}</>;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function Stagger({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const budget = useMotionBudget();
  if (!canAnimate(budget)) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.06 } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const budget = useMotionBudget();
  if (!canAnimate(budget)) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 12 },
        show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 24 } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function BarChart({
  items,
}: {
  items: { label: string; value: number }[];
}) {
  const budget = useMotionBudget();
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const width = `${Math.max(6, (item.value / max) * 100)}%`;
        return (
          <div key={item.label}>
            <div className="mb-1 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>{item.label}</span>
              <span className="font-semibold text-zinc-700 dark:text-zinc-200">
                <AnimatedNumber value={item.value} />
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-white/10">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#4ade80] to-[#15803d]"
                initial={canAnimate(budget) ? { width: 0 } : false}
                animate={{ width }}
                transition={{ type: 'spring', stiffness: 80, damping: 18 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PaperPlaneSend({ onDone }: { onDone?: () => void }) {
  const budget = useMotionBudget();
  const [flying, setFlying] = useState(false);

  const send = () => {
    if (flying) return;
    setFlying(true);
    window.setTimeout(() => {
      setFlying(false);
      onDone?.();
    }, canAnimate(budget) ? 900 : 0);
  };

  return (
    <button
      type="button"
      onClick={send}
      className="relative flex h-12 items-center gap-2 overflow-hidden rounded-2xl bg-[#102117] px-4 text-sm font-semibold text-white"
    >
      <motion.span
        aria-hidden
        className="absolute left-3 text-lg"
        animate={
          flying && canAnimate(budget)
            ? { x: 180, y: -28, rotate: -18, opacity: [1, 1, 0] }
            : { x: 0, y: 0, rotate: 0, opacity: 1 }
        }
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        ✈
      </motion.span>
      <span className="pl-7">{flying ? 'Đã gửi' : 'Gửi báo cáo'}</span>
    </button>
  );
}

export function useRipple() {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const id = Date.now();
    setRipples((current) => [
      ...current,
      { id, x: event.clientX - rect.left, y: event.clientY - rect.top },
    ]);
    window.setTimeout(() => {
      setRipples((current) => current.filter((item) => item.id !== id));
    }, 500);
  };

  const ripplesNode = ripples.map((ripple) => (
    <span
      key={ripple.id}
      className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-[ripple_0.5s_ease-out] rounded-full bg-white/40"
      style={{ left: ripple.x, top: ripple.y }}
    />
  ));

  return { ref, onPointerDown, ripplesNode };
}
