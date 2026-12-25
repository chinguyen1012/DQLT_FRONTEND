export const PAGE_SIZES = [10, 20, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

export function PageSizeSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: PageSize) => void;
}) {
  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-xl bg-zinc-100 p-0.5 dark:bg-white/10"
      role="group"
      aria-label="Số dòng mỗi trang"
    >
      {PAGE_SIZES.map((size) => {
        const active = value === size;
        return (
          <button
            key={size}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(size)}
            className={`min-w-8 rounded-lg px-2 py-1 text-xs font-semibold tabular-nums transition ${
              active
                ? 'bg-white text-[#146c3a] shadow-sm dark:bg-[#102018] dark:text-[#86efac]'
                : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {size}
          </button>
        );
      })}
    </div>
  );
}
