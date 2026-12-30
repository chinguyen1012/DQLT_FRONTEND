import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { formatBirthDate, isBirthDate } from '@/lib/types';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const MONTHS = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12',
];
const MIN_YEAR = 1900;
const SPRING = { type: 'spring' as const, stiffness: 460, damping: 22, mass: 0.72 };
const BOUNCE = { type: 'spring' as const, stiffness: 520, damping: 18, mass: 0.55 };

type Panel = 'days' | 'months' | 'years';
type Box = { top: number; left: number; width: number };

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function toIso(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function todayIso() {
  const now = new Date();
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function parseIso(value?: string) {
  if (!isBirthDate(value)) return null;
  const [year, month, day] = value!.split('-').map(Number);
  return { year, month, day };
}

function displayDate(value?: string) {
  return isBirthDate(value) ? formatBirthDate({ ngaySinh: value }) : '';
}

function maskDateInput(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseTypedDate(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/\D/g, '');
  let day = 0;
  let month = 0;
  let year = 0;
  if (/^\d{8}$/.test(digits) && !/[\/\-.]/.test(trimmed)) {
    day = Number(digits.slice(0, 2));
    month = Number(digits.slice(2, 4));
    year = Number(digits.slice(4));
  } else {
    const match = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(trimmed);
    if (!match) return null;
    day = Number(match[1]);
    month = Number(match[2]);
    year = Number(match[3]);
  }
  const iso = toIso(year, month, day);
  return isBirthDate(iso) ? iso : null;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function mondayIndex(year: number, month: number) {
  const weekday = new Date(year, month - 1, 1).getDay();
  return weekday === 0 ? 6 : weekday - 1;
}

export default function BirthDatePicker({
  value,
  onChange,
  placeholder = 'dd/mm/yyyy',
  hintYear,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hintYear?: number | null;
  disabled?: boolean;
}) {
  const id = useId();
  const budget = useMotionBudget();
  const animate = canAnimate(budget);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const emittedRef = useRef(value);
  const [text, setText] = useState(() => displayDate(value));
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const selected = parseIso(value);
  const today = todayIso();
  const currentYear = new Date().getFullYear();
  const fallbackYear = hintYear && hintYear >= MIN_YEAR && hintYear <= currentYear ? hintYear : 1990;
  const [cursorYear, setCursorYear] = useState(selected?.year || fallbackYear);
  const [cursorMonth, setCursorMonth] = useState(selected?.month || 1);
  const [panel, setPanel] = useState<Panel>('days');
  const [slide, setSlide] = useState(0);
  const [yearPage, setYearPage] = useState(Math.floor((selected?.year || fallbackYear) / 12) * 12);
  const typed = parseTypedDate(text);
  const invalid = Boolean(text.trim()) && typed === null;

  const cells = useMemo(() => {
    const lead = mondayIndex(cursorYear, cursorMonth);
    const total = daysInMonth(cursorYear, cursorMonth);
    const items: Array<{ key: string; day?: number; iso?: string; disabled?: boolean }> = [];
    for (let i = 0; i < lead; i += 1) items.push({ key: `e-${i}` });
    for (let day = 1; day <= total; day += 1) {
      const iso = toIso(cursorYear, cursorMonth, day);
      items.push({
        key: iso,
        day,
        iso,
        disabled: iso > today || cursorYear < MIN_YEAR,
      });
    }
    while (items.length % 7 !== 0) items.push({ key: `t-${items.length}` });
    return items;
  }, [cursorMonth, cursorYear, today]);

  const years = useMemo(() => {
    const start = Math.max(MIN_YEAR, yearPage);
    return Array.from({ length: 12 }, (_, index) => start + index).filter(
      (year) => year >= MIN_YEAR && year <= currentYear,
    );
  }, [currentYear, yearPage]);

  const emit = (next: string) => {
    emittedRef.current = next;
    onChange(next);
  };

  const jumpTo = (iso: string) => {
    const next = parseIso(iso);
    if (!next) return;
    setCursorYear(next.year);
    setCursorMonth(next.month);
    setYearPage(Math.floor(next.year / 12) * 12);
    setPanel('days');
  };

  const updateRect = () => {
    if (wrapRef.current) setRect(wrapRef.current.getBoundingClientRect());
  };

  useEffect(() => {
    if (value === emittedRef.current) return;
    emittedRef.current = value;
    setText(displayDate(value));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    updateRect();
    const onScroll = () => updateRect();
    window.addEventListener('resize', onScroll);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !rect) {
      setBox(null);
      return;
    }
    const width = Math.min(Math.max(rect.width, 292), window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const measured = panelRef.current?.offsetHeight || 360;
    const gap = 8;
    const spaceBelow = window.innerHeight - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const openUp = spaceBelow < Math.min(measured, 320) && spaceAbove > spaceBelow;
    const top = openUp
      ? Math.max(8, rect.top - Math.min(measured, spaceAbove) - gap)
      : rect.bottom + gap;
    setBox({ top, left, width });
  }, [open, rect, panel, cursorMonth, cursorYear, yearPage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        inputRef.current?.focus();
      }
    };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || wrapRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  const openPicker = () => {
    if (disabled) return;
    const next = parseIso(value) || (typed ? parseIso(typed) : null);
    const year = next?.year || fallbackYear;
    setCursorYear(year);
    setCursorMonth(next?.month || 1);
    setYearPage(Math.floor(year / 12) * 12);
    setPanel('days');
    setSlide(0);
    setOpen(true);
  };

  const shiftMonth = (delta: number) => {
    const date = new Date(cursorYear, cursorMonth - 1 + delta, 1);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    if (year < MIN_YEAR || year > currentYear) return;
    if (year === currentYear && month > new Date().getMonth() + 1) return;
    setSlide(delta);
    setCursorYear(year);
    setCursorMonth(month);
  };

  const pickDay = (iso: string) => {
    setText(displayDate(iso));
    emit(iso);
    setOpen(false);
    inputRef.current?.focus();
  };

  const applyTyped = (raw: string) => {
    const nextText = /[\/\-.]/.test(raw) ? raw.replace(/[^\d\/\-.]/g, '').slice(0, 10) : maskDateInput(raw);
    setText(nextText);
    const parsed = parseTypedDate(nextText);
    if (parsed) {
      emit(parsed);
      jumpTo(parsed);
      return;
    }
    if (parsed === '') {
      emit('');
      return;
    }
    if (value) emit('');
  };

  const normalizeTyped = () => {
    const parsed = parseTypedDate(text);
    if (parsed) {
      setText(displayDate(parsed));
      emit(parsed);
      jumpTo(parsed);
    }
  };

  return (
    <div>
      <div
        ref={wrapRef}
        className={`flex w-full items-center gap-2 rounded-xl border bg-zinc-50 px-3.5 py-2.5 transition focus-within:bg-white focus-within:ring-2 dark:bg-white/5 dark:focus-within:bg-[#102018] ${
          invalid
            ? 'border-red-300 focus-within:border-red-400 focus-within:ring-red-200 dark:border-red-500/40'
            : 'border-zinc-200 focus-within:border-[#1f7a45] focus-within:ring-[#1f7a45]/15 dark:border-white/10'
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          disabled={disabled}
          value={text}
          inputMode="numeric"
          autoComplete="bday"
          placeholder={hintYear ? `Năm ${hintYear} · dd/mm/yyyy` : placeholder}
          aria-invalid={invalid}
          onChange={(event) => applyTyped(event.target.value)}
          onBlur={normalizeTyped}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              normalizeTyped();
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-base text-zinc-900 outline-none placeholder:text-zinc-400 disabled:opacity-60 dark:text-zinc-100"
        />
        <button
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label="Mở lịch chọn ngày sinh"
          onClick={() => (open ? setOpen(false) : openPicker())}
          className="rounded-lg p-1 text-[#146c3a] hover:bg-[#e7f6ec] disabled:opacity-60 dark:text-[#86efac] dark:hover:bg-[#22c55e]/15"
        >
          <CalendarDays className="h-4 w-4" />
        </button>
      </div>
      {invalid ? (
        <p className="mt-1 text-xs text-red-600">Nhập theo ngày/tháng/năm, ví dụ 15/03/1988</p>
      ) : null}
      {open && rect
        ? createPortal(
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-labelledby={id}
              initial={animate ? { opacity: 0, y: 14, scale: 0.86 } : false}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={animate ? SPRING : { duration: 0 }}
              className="fixed z-[130] overflow-hidden rounded-3xl border border-white/70 bg-white/95 p-3 shadow-[0_22px_60px_-24px_rgba(8,30,18,0.55)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102018]/95"
              style={{
                top: box?.top ?? rect.bottom + 8,
                left: box?.left ?? rect.left,
                width: box?.width ?? Math.max(rect.width, 292),
              }}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <motion.button
                  type="button"
                  whileTap={animate ? { scale: 0.86 } : undefined}
                  className="rounded-xl p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"
                  onClick={() => (panel === 'years' ? setYearPage((page) => Math.max(MIN_YEAR, page - 12)) : shiftMonth(-1))}
                  aria-label="Trước"
                >
                  <ChevronLeft className="h-4 w-4" />
                </motion.button>
                <div className="flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    className="rounded-xl px-2 py-1 text-sm font-semibold text-[#146c3a] hover:bg-[#e7f6ec] dark:text-[#86efac] dark:hover:bg-[#22c55e]/15"
                    onClick={() => setPanel(panel === 'months' ? 'days' : 'months')}
                  >
                    {MONTHS[cursorMonth - 1]}
                  </button>
                  <button
                    type="button"
                    className="rounded-xl px-2 py-1 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-white/10"
                    onClick={() => {
                      setYearPage(Math.floor(cursorYear / 12) * 12);
                      setPanel(panel === 'years' ? 'days' : 'years');
                    }}
                  >
                    {cursorYear}
                  </button>
                </div>
                <motion.button
                  type="button"
                  whileTap={animate ? { scale: 0.86 } : undefined}
                  className="rounded-xl p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"
                  onClick={() =>
                    panel === 'years'
                      ? setYearPage((page) => Math.min(Math.floor(currentYear / 12) * 12, page + 12))
                      : shiftMonth(1)
                  }
                  aria-label="Sau"
                >
                  <ChevronRight className="h-4 w-4" />
                </motion.button>
              </div>

              <AnimatePresence mode="wait" initial={false} custom={slide}>
                {panel === 'days' ? (
                  <motion.div
                    key={`days-${cursorYear}-${cursorMonth}`}
                    custom={slide}
                    initial={animate ? { opacity: 0, x: slide >= 0 ? 28 : -28, scale: 0.96 } : false}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={animate ? { opacity: 0, x: slide >= 0 ? -22 : 22, scale: 0.96 } : undefined}
                    transition={animate ? SPRING : { duration: 0 }}
                  >
                    <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                      {WEEKDAYS.map((day) => (
                        <span key={day} className="py-1">
                          {day}
                        </span>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {cells.map((cell, index) => {
                        if (!cell.day || !cell.iso) {
                          return <span key={cell.key} className="h-9" />;
                        }
                        const isSelected = cell.iso === value;
                        const isToday = cell.iso === today;
                        return (
                          <motion.button
                            key={cell.key}
                            type="button"
                            disabled={cell.disabled}
                            initial={animate ? { opacity: 0, scale: 0.7 } : false}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={
                              animate
                                ? { ...BOUNCE, delay: Math.min(index, 20) * 0.012 }
                                : { duration: 0 }
                            }
                            whileHover={animate && !cell.disabled ? { scale: 1.08 } : undefined}
                            whileTap={animate && !cell.disabled ? { scale: 0.88 } : undefined}
                            onClick={() => pickDay(cell.iso!)}
                            className={`h-9 rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:text-zinc-300 dark:disabled:text-zinc-600 ${
                              isSelected
                                ? 'bg-[#146c3a] text-white shadow-[0_8px_18px_-10px_rgba(20,108,58,0.9)]'
                                : isToday
                                  ? 'bg-[#e7f6ec] text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]'
                                  : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-white/10'
                            }`}
                          >
                            {cell.day}
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : null}

                {panel === 'months' ? (
                  <motion.div
                    key="months"
                    initial={animate ? { opacity: 0, y: 12, scale: 0.94 } : false}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={animate ? { opacity: 0, y: -8, scale: 0.96 } : undefined}
                    transition={animate ? SPRING : { duration: 0 }}
                    className="grid grid-cols-3 gap-2"
                  >
                    {MONTHS.map((month, index) => {
                      const monthNumber = index + 1;
                      const blocked =
                        cursorYear === currentYear && monthNumber > new Date().getMonth() + 1;
                      const active = monthNumber === cursorMonth;
                      return (
                        <motion.button
                          key={month}
                          type="button"
                          disabled={blocked}
                          whileTap={animate && !blocked ? { scale: 0.92 } : undefined}
                          onClick={() => {
                            setCursorMonth(monthNumber);
                            setPanel('days');
                          }}
                          className={`rounded-2xl px-2 py-3 text-sm font-semibold disabled:opacity-40 ${
                            active
                              ? 'bg-[#146c3a] text-white'
                              : 'bg-zinc-50 text-zinc-700 hover:bg-[#e7f6ec] hover:text-[#146c3a] dark:bg-white/5 dark:text-zinc-100'
                          }`}
                        >
                          {month.replace('Tháng ', 'Th ')}
                        </motion.button>
                      );
                    })}
                  </motion.div>
                ) : null}

                {panel === 'years' ? (
                  <motion.div
                    key={`years-${yearPage}`}
                    initial={animate ? { opacity: 0, y: 12, scale: 0.94 } : false}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={animate ? { opacity: 0, y: -8, scale: 0.96 } : undefined}
                    transition={animate ? SPRING : { duration: 0 }}
                    className="grid grid-cols-3 gap-2"
                  >
                    {years.map((year) => {
                      const active = year === cursorYear;
                      return (
                        <motion.button
                          key={year}
                          type="button"
                          whileTap={animate ? { scale: 0.92 } : undefined}
                          onClick={() => {
                            setCursorYear(year);
                            if (year === currentYear && cursorMonth > new Date().getMonth() + 1) {
                              setCursorMonth(new Date().getMonth() + 1);
                            }
                            setPanel('months');
                          }}
                          className={`rounded-2xl px-2 py-3 text-sm font-semibold ${
                            active
                              ? 'bg-[#146c3a] text-white'
                              : 'bg-zinc-50 text-zinc-700 hover:bg-[#e7f6ec] hover:text-[#146c3a] dark:bg-white/5 dark:text-zinc-100'
                          }`}
                        >
                          {year}
                        </motion.button>
                      );
                    })}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>,
            document.body,
          )
        : null}
    </div>
  );
}
