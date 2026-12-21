import {
  AnimatedNumber,
  BarChart,
  Glass,
  PaperPlaneSend,
  Skeleton,
  Stagger,
  StaggerItem,
  Typewriter,
} from '@/components/motion/MotionBits';
import { EmptyState } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { canAnimate, useMotionBudget } from '@/lib/motion-prefs';
import { Household, MilitiaCard, managerOf, peopleCount } from '@/lib/types';
import { motion } from 'framer-motion';
import { GripVertical, Home, Shield, UserRound, Users } from 'lucide-react';
import Link from 'next/link';
import { cloneElement, isValidElement, useEffect, useMemo, useState } from 'react';

export type Overview = {
  hoDan: number;
  thanhVien: number;
  nhanKhau: number;
  danQuanCount?: number;
  recent: Household[];
  danQuan?: MilitiaCard[];
};

type WidgetId = 'stats' | 'chart' | 'militia' | 'recent';

const DEFAULT_ORDER: WidgetId[] = ['stats', 'chart', 'militia', 'recent'];

function loadOrder(): WidgetId[] {
  try {
    const raw = localStorage.getItem('dqlt-dashboard-order');
    if (!raw) return DEFAULT_ORDER;
    const parsed = JSON.parse(raw) as WidgetId[];
    const valid = parsed.filter((id) => DEFAULT_ORDER.includes(id));
    const missing = DEFAULT_ORDER.filter((id) => !valid.includes(id));
    return [...valid, ...missing];
  } catch {
    return DEFAULT_ORDER;
  }
}

function WidgetShell({
  id,
  title,
  action,
  children,
  draggable,
  dragging,
  onGripPointerDown,
}: {
  id: WidgetId;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  draggable: boolean;
  dragging?: boolean;
  onGripPointerDown?: (id: WidgetId, event: React.PointerEvent<HTMLButtonElement>) => void;
}) {
  return (
    <motion.div
      layout
      data-widget={id}
      className={`${spanClass(id)} ${dragging ? 'z-20 scale-[1.02] opacity-90' : ''}`}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
    >
      <Glass className="h-full p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {draggable ? (
              <button
                type="button"
                aria-label={`Kéo để sắp xếp ${title}`}
                className="touch-none cursor-grab rounded-lg p-1 text-zinc-400 active:cursor-grabbing"
                onPointerDown={(event) => onGripPointerDown?.(id, event)}
              >
                <GripVertical className="h-4 w-4" />
              </button>
            ) : null}
            <h2 className="font-bold text-[#122018] dark:text-white">{title}</h2>
          </div>
          {action}
        </div>
        {children}
      </Glass>
    </motion.div>
  );
}

function spanClass(id: WidgetId) {
  if (id === 'stats' || id === 'chart') return 'md:col-span-1';
  return 'md:col-span-2';
}

function widgetsVisible(id: WidgetId, isBch: boolean) {
  return id !== 'militia' || isBch;
}

export default function DashboardView({
  data,
  error,
  loading,
}: {
  data: Overview | null;
  error: string;
  loading: boolean;
}) {
  const { user } = useAuth();
  const budget = useMotionBudget();
  const isBch = user?.role === 'BCH';
  const [order, setOrder] = useState<WidgetId[]>(DEFAULT_ORDER);
  const [orderReady, setOrderReady] = useState(false);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const draggable = canAnimate(budget);

  const moveWidget = (fromId: WidgetId, toId: WidgetId) => {
    if (fromId === toId) return;
    setOrder((current) => {
      const next = current.filter((id) => widgetsVisible(id, isBch));
      const from = next.indexOf(fromId);
      const to = next.indexOf(toId);
      if (from < 0 || to < 0) return current;
      next.splice(from, 1);
      next.splice(to, 0, fromId);
      return next;
    });
  };

  const onGripPointerDown = (id: WidgetId, event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(id);

    const finish = (upEvent: PointerEvent) => {
      const target = document
        .elementFromPoint(upEvent.clientX, upEvent.clientY)
        ?.closest('[data-widget]')
        ?.getAttribute('data-widget') as WidgetId | null;
      if (target) moveWidget(id, target);
      setDragging(null);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', cancel);
    };
    const cancel = () => {
      setDragging(null);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', cancel);
    };
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', cancel);
  };

  useEffect(() => {
    setOrder(loadOrder());
    setOrderReady(true);
  }, []);

  useEffect(() => {
    if (!orderReady) return;
    localStorage.setItem('dqlt-dashboard-order', JSON.stringify(order));
  }, [order, orderReady]);

  const cards = useMemo(() => {
    const base = [
      { label: 'Hộ dân', value: data?.hoDan ?? 0, icon: Home },
      { label: 'Nhân khẩu', value: data?.nhanKhau ?? 0, icon: UserRound },
    ];
    if (isBch) base.unshift({ label: 'Dân quân', value: data?.danQuanCount ?? 0, icon: Users });
    else base.unshift({ label: 'Hộ đang phụ trách', value: data?.hoDan ?? 0, icon: Home });
    return base;
  }, [data, isBch]);

  const chartItems = [
    { label: 'Hộ dân', value: data?.hoDan ?? 0 },
    { label: 'Thành viên', value: data?.thanhVien ?? 0 },
    { label: 'Nhân khẩu', value: data?.nhanKhau ?? 0 },
    ...(isBch ? [{ label: 'Dân quân', value: data?.danQuanCount ?? 0 }] : []),
  ];

  const widgets: Record<WidgetId, React.ReactNode> = {
    stats: (
      <WidgetShell
        id="stats"
        title="Số liệu"
        draggable={draggable}
        dragging={dragging === 'stats'}
        onGripPointerDown={onGripPointerDown}
      >
        {loading ? (
          <div className="grid gap-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : (
          <Stagger className="grid gap-3">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <StaggerItem key={card.label}>
                  <div className="rounded-2xl bg-white/70 p-3 ring-1 ring-black/5 dark:bg-white/5 dark:ring-white/10">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">{card.label}</p>
                      <div className="rounded-xl bg-[#e7f6ec] p-2 text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-2 text-3xl font-bold">
                      <AnimatedNumber value={card.value} />
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        )}
      </WidgetShell>
    ),
    chart: (
      <WidgetShell
        id="chart"
        title="Biểu đồ"
        draggable={draggable}
        dragging={dragging === 'chart'}
        onGripPointerDown={onGripPointerDown}
      >
        {loading ? <Skeleton className="h-44" /> : <BarChart items={chartItems} />}
        <div className="mt-4">
          <PaperPlaneSend />
        </div>
      </WidgetShell>
    ),
    militia: isBch ? (
      <WidgetShell
        id="militia"
        title="Dân quân"
        draggable={draggable}
        dragging={dragging === 'militia'}
        onGripPointerDown={onGripPointerDown}
        action={
          <Link href="/dan-quan" className="text-sm font-semibold text-[#146c3a] dark:text-[#86efac]">
            Quản lý
          </Link>
        }
      >
        {loading ? (
          <Skeleton className="h-40" />
        ) : data && data.danQuan?.length === 0 ? (
          <EmptyState title="Chưa có dân quân" description="Tạo tài khoản dân quân để giao quản lý hộ dân." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {(data?.danQuan || []).map((item) => (
              <Link
                key={item._id}
                href={`/dan-quan/${item._id}`}
                className="rounded-2xl bg-white/70 p-4 ring-1 ring-black/5 transition hover:-translate-y-0.5 dark:bg-white/5 dark:ring-white/10"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-zinc-500">@{item.username}</p>
                  </div>
                  <Shield className="h-4 w-4 text-[#1f7a45]" />
                </div>
                <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
                  {item.khuVuc || 'Chưa ghi khu vực'} · {item.phone || 'Chưa có SĐT'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-[#e7f6ec] px-2.5 py-1 text-[#146c3a]">{item.householdCount} hộ</span>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-zinc-600 dark:bg-white/10 dark:text-zinc-200">
                    {item.householdCount + item.memberCount} nhân khẩu
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </WidgetShell>
    ) : null,
    recent: (
      <WidgetShell
        id="recent"
        title="Hộ mới cập nhật"
        draggable={draggable}
        dragging={dragging === 'recent'}
        onGripPointerDown={onGripPointerDown}
        action={
          <Link href="/ho-dan" className="text-sm font-semibold text-[#146c3a] dark:text-[#86efac]">
            Xem danh sách
          </Link>
        }
      >
        {loading ? (
          <Skeleton className="h-40" />
        ) : data && data.recent.length === 0 ? (
          <EmptyState title="Chưa có hộ dân" description="Thêm hộ đầu tiên ở mục Hộ dân." />
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white/60 ring-1 ring-black/5 dark:bg-white/5 dark:ring-white/10">
            {(data?.recent || []).map((item) => {
              const manager = managerOf(item.managedBy);
              return (
                <Link
                  key={item._id}
                  href={`/ho-dan/${item._id}`}
                  className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3 last:border-0 hover:bg-white/80 dark:border-white/10 dark:hover:bg-white/5"
                >
                  <div>
                    <p className="font-semibold">{item.hoTen}</p>
                    <p className="text-sm text-zinc-500">
                      {item.tuoi} tuổi · {item.diaChi} · {item.soDienThoai}
                    </p>
                  </div>
                  <div className="text-right text-sm text-zinc-500">
                    <p>{peopleCount(item)} nhân khẩu</p>
                    {isBch && manager ? <p>{manager.name}</p> : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </WidgetShell>
    ),
  };

  const visible = order.filter((id) => widgets[id]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#146c3a] dark:text-[#86efac]">
            Bảng điều khiển
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            <Typewriter text={isBch ? 'Ban Chỉ Huy' : 'Hộ dân của tôi'} />
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
            {isBch
              ? 'Kéo biểu tượng tay nắm để sắp xếp khối. Số liệu lấy trực tiếp từ hệ thống.'
              : 'Chỉ hiển thị những hộ do tài khoản này thêm và phụ trách.'}
          </p>
        </div>
      </div>
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {visible.map((id) => {
          const node = widgets[id];
          return isValidElement(node) ? cloneElement(node, { key: id }) : null;
        })}
      </div>
    </div>
  );
}
