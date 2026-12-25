import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type ComboboxOption = {
  value: string;
  label: string;
  hint?: string;
};

type MenuBox = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export function Combobox({
  value,
  onChange,
  options,
  placeholder = 'Chọn',
  disabled,
  className = '',
  searchable = false,
  searchPlaceholder = 'Tìm...',
}: {
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [box, setBox] = useState<MenuBox | null>(null);
  const selected = options.find((item) => item.value === value);

  const menu = useMemo(() => {
    if (!searchable) return options;
    const q = foldSearch(query);
    if (!q) return options;
    return options.filter((item) => foldSearch(`${item.label} ${item.hint || ''}`).includes(q));
  }, [options, query, searchable]);

  const updateRect = () => {
    if (buttonRef.current) setRect(buttonRef.current.getBoundingClientRect());
  };

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    updateRect();
    const onScroll = () => updateRect();
    window.addEventListener('resize', onScroll);
    window.addEventListener('scroll', onScroll, true);
    const focusTimer = searchable
      ? window.setTimeout(() => searchRef.current?.focus(), 0)
      : 0;
    return () => {
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('scroll', onScroll, true);
      if (focusTimer) window.clearTimeout(focusTimer);
    };
  }, [open, searchable]);

  useLayoutEffect(() => {
    if (!open || !rect) {
      setBox(null);
      return;
    }
    const gap = 8;
    const width = Math.min(Math.max(rect.width, 220), window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const measured = menuRef.current?.offsetHeight || 256;
    const spaceBelow = window.innerHeight - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const openUp = spaceBelow < Math.min(measured, 280) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(160, Math.min(320, openUp ? spaceAbove : spaceBelow));
    const height = Math.min(measured, maxHeight);
    const top = openUp ? Math.max(8, rect.top - height - gap) : rect.bottom + gap;
    setBox({ top, left, width, maxHeight });
  }, [open, rect, menu.length, query, searchable, selected?.hint]);

  useEffect(() => {
    if (!open) return;
    const index = Math.max(
      0,
      menu.findIndex((item) => item.value === value),
    );
    setActive(index);
  }, [open, menu, value]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive((current) => Math.min(Math.max(menu.length - 1, 0), current + 1));
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive((current) => Math.max(0, current - 1));
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const item = menu[active];
        if (item) {
          onChange(item.value);
          setOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, menu, active, onChange]);

  return (
    <div className={className}>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/80 px-3.5 py-2.5 text-left text-sm text-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] outline-none ring-1 ring-black/5 transition hover:bg-white focus:ring-2 focus:ring-[#1f7a45]/25 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-zinc-100 dark:ring-white/10"
      >
        <span className={`min-w-0 truncate ${selected ? '' : 'text-zinc-400'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && rect
        ? createPortal(
            <div className="fixed inset-0 z-[120]" onMouseDown={() => setOpen(false)}>
              <div
                ref={menuRef}
                className="absolute flex flex-col overflow-hidden rounded-2xl border border-white/60 bg-white/95 p-1.5 shadow-[0_18px_50px_-24px_rgba(8,30,18,0.55)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102018]/95"
                style={{
                  top: box?.top ?? rect.bottom + 8,
                  left: box?.left ?? rect.left,
                  width: box?.width ?? Math.max(rect.width, 220),
                  maxHeight: box?.maxHeight ?? 320,
                }}
                onMouseDown={(event) => event.stopPropagation()}
              >
                {searchable ? (
                  <label className="relative mb-1.5 block px-0.5 pt-0.5">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      ref={searchRef}
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={searchPlaceholder}
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-base text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-[#1f7a45] focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-zinc-100"
                    />
                  </label>
                ) : null}
                <ul
                  role="listbox"
                  aria-labelledby={id}
                  className="min-h-0 flex-1 overflow-auto"
                >
                  {menu.map((item, index) => {
                    const isSelected = item.value === value;
                    return (
                      <li key={item.value || item.label}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                            index === active
                              ? 'bg-[#e7f6ec] text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]'
                              : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-white/5'
                          }`}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => {
                            onChange(item.value);
                            setOpen(false);
                          }}
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{item.label}</span>
                            {item.hint ? (
                              <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">{item.hint}</span>
                            ) : null}
                          </span>
                          {isSelected ? <Check className="h-4 w-4 shrink-0" /> : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {searchable && menu.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-zinc-500">Không tìm thấy.</p>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function foldSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}
