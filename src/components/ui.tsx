import { useRipple } from '@/components/motion/MotionBits';
import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { X } from 'lucide-react';
import { ButtonHTMLAttributes, ReactNode, useState } from 'react';

export const inputClass =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-base text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-[#1f7a45] focus:bg-white focus:ring-2 focus:ring-[#1f7a45]/15 dark:border-white/10 dark:bg-white/5 dark:text-zinc-100 dark:focus:bg-[#102018]';

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-200">
        {label}
      </span>
      {children}
    </label>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'danger' | 'soft';
};

export function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  onPointerDown,
  onMouseMove,
  onMouseLeave,
  ...props
}: ButtonProps) {
  const budget = useMotionBudget();
  const ripple = useRipple();
  const [magnet, setMagnet] = useState({ x: 0, y: 0 });
  const styles = {
    primary: 'bg-[#1f7a45] text-white hover:bg-[#186438]',
    ghost: 'bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-white/10 dark:text-zinc-100 dark:ring-white/10',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    soft: 'bg-[#e7f6ec] text-[#146c3a] hover:bg-[#d7f0e0] dark:bg-[#22c55e]/15 dark:text-[#86efac]',
  }[variant];

  return (
    <button
      ref={ripple.ref}
      type={type}
      className={`relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${className}`}
      style={{ transform: `translate(${magnet.x}px, ${magnet.y}px)` }}
      onPointerDown={(event) => {
        ripple.onPointerDown(event);
        onPointerDown?.(event);
      }}
      onMouseMove={(event) => {
        if (canAnimate(budget) && budget.pointerFine) {
          const rect = event.currentTarget.getBoundingClientRect();
          setMagnet({
            x: (event.clientX - rect.left - rect.width / 2) * 0.18,
            y: (event.clientY - rect.top - rect.height / 2) * 0.18,
          });
        }
        onMouseMove?.(event);
      }}
      onMouseLeave={(event) => {
        setMagnet({ x: 0, y: 0 });
        onMouseLeave?.(event);
      }}
      {...props}
    >
      {ripple.ripplesNode}
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#122018] dark:text-white">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-3 sm:items-center"
      onMouseDown={onClose}
    >
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl dark:bg-[#102018] ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold text-[#122018] dark:text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Alert({
  children,
  tone = 'error',
}: {
  children: ReactNode;
  tone?: 'error' | 'ok';
}) {
  const styles =
    tone === 'ok'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
      : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200';
  return (
    <div className={`rounded-xl border px-3 py-2 text-sm ${styles}`}>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 px-6 py-12 text-center dark:border-white/15 dark:bg-white/5">
      <p className="font-semibold text-zinc-800 dark:text-zinc-100">{title}</p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
    </div>
  );
}
