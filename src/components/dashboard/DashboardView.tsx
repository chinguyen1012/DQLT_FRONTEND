import {
  FunnelList,
  MeterList,
  MonthBars,
  ShareBars,
  TrendChart,
  type DayPoint,
  type MonthPoint,
} from '@/components/dashboard/OverviewChart';
import { AnimatedNumber, Skeleton } from '@/components/motion/MotionBits';
import { EmptyState } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/lib/format';
import { Household, MilitiaCard, birthCaption, householdPlace, managerOf, peopleCount } from '@/lib/types';
import {
  Home,
  MapPin,
  Plus,
  Shield,
  UserRound,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { ReactNode, useMemo } from 'react';

export type Overview = {
  hoDan: number;
  thanhVien: number;
  nhanKhau: number;
  avgPeople?: number;
  danQuanCount?: number;
  danQuanActive?: number;
  danQuanLocked?: number;
  unassignedMilitia?: number;
  withLocation?: number;
  withoutLocation?: number;
  withNote?: number;
  withKhuPho?: number;
  withBirthYear?: number;
  withPhone?: number;
  newThisMonth?: number;
  newLastMonth?: number;
  recent: Household[];
  danQuan?: MilitiaCard[];
  byKhuPho?: { name: string; hoDan: number; nhanKhau: number }[];
  byRelation?: { name: string; count: number }[];
  byAge?: { label: string; count: number }[];
  monthly?: MonthPoint[];
  daily?: DayPoint[];
  funnel?: { label: string; value: number }[];
};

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
  const isBch = user?.role === 'BCH';
  const today = new Date().toLocaleDateString('vi-VN');

  const cards = useMemo(() => {
    const monthDelta = deltaText(data?.newThisMonth ?? 0, data?.newLastMonth ?? 0);
    const base = [
      {
        label: 'Hộ dân',
        value: data?.hoDan ?? 0,
        hint: monthDelta,
        icon: Home,
      },
      {
        label: 'Nhân khẩu',
        value: data?.nhanKhau ?? 0,
        hint: `${data?.thanhVien ?? 0} thành viên trong hộ`,
        icon: UserRound,
      },
      {
        label: 'TB người / hộ',
        value: data?.avgPeople ?? 0,
        hint: 'Chủ hộ tính vào nhân khẩu',
        icon: Users,
        decimals: true,
      },
      isBch
        ? {
            label: 'Dân quân',
            value: data?.danQuanCount ?? 0,
            hint: `${data?.danQuanActive ?? 0} đang hoạt động · ${data?.danQuanLocked ?? 0} khóa`,
            icon: Shield,
          }
        : {
            label: 'Đã ghim vị trí',
            value: data?.withLocation ?? 0,
            hint: `${data?.withoutLocation ?? 0} hộ chưa ghim`,
            icon: MapPin,
          },
    ];
    return base;
  }, [data, isBch]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#146c3a] dark:text-[#86efac]">
            Tổng quan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            Xin chào, {user?.name || 'bạn'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
            {isBch
              ? 'Số liệu toàn đơn vị: hộ dân, nhân khẩu, khu phố, vị trí ghim và dân quân phụ trách.'
              : 'Số liệu các hộ do tài khoản này thêm và phụ trách.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-black/5 bg-white/80 px-3 py-2 text-xs font-medium text-zinc-600 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300">
            {today}
          </span>
          <Link
            href="/ho-dan"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#146c3a] px-3 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Hộ dân
          </Link>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl bg-zinc-100/80 p-1.5 dark:bg-white/[0.04]">
              <div className="rounded-xl bg-white px-4 py-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-white/[0.06]">
                <p className="flex items-center gap-2 text-[13px] text-zinc-500">
                  <span className="grid size-5 place-items-center rounded-md bg-[#146c3a] text-white">
                    <Icon className="size-3" />
                  </span>
                  {card.label}
                </p>
                <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight">
                  {loading ? '—' : card.decimals ? (data?.avgPeople ?? 0).toFixed(1) : <AnimatedNumber value={card.value} />}
                </p>
              </div>
              <p className="px-2.5 pt-2 pb-1 text-xs text-emerald-700 dark:text-emerald-400">{card.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <DashCard title="Hộ mới theo ngày" description="30 ngày gần nhất so với 30 ngày trước.">
          {loading ? <Skeleton className="h-64" /> : <TrendChart daily={data?.daily || []} />}
        </DashCard>
        <DashCard
          title="Biến động 6 tháng"
          description={
            isBch
              ? 'Hộ dân, nhân khẩu và dân quân theo tháng tạo.'
              : 'Hộ dân và nhân khẩu theo tháng tạo.'
          }
        >
          {loading ? <Skeleton className="h-64" /> : <MonthBars monthly={data?.monthly || []} />}
        </DashCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <DashCard title="Độ phủ hồ sơ" description="Tỷ lệ hộ đã đủ thông tin quản lý.">
          {loading ? (
            <Skeleton className="h-48" />
          ) : (
            <MeterList
              items={[
                { label: 'Đã ghim vị trí', value: data?.withLocation ?? 0, total: data?.hoDan ?? 0 },
                { label: 'Có ghi chú', value: data?.withNote ?? 0, total: data?.hoDan ?? 0 },
                { label: 'Có khu phố', value: data?.withKhuPho ?? 0, total: data?.hoDan ?? 0 },
                { label: 'Có ngày sinh chủ hộ', value: data?.withBirthYear ?? 0, total: data?.hoDan ?? 0 },
              ]}
            />
          )}
        </DashCard>
        <DashCard title="Phễu hồ sơ" description="Từ hộ dân đến số điện thoại, khu phố và vị trí ghim.">
          {loading ? <Skeleton className="h-48" /> : <FunnelList items={data?.funnel || []} />}
        </DashCard>
        <DashCard title="Nhóm tuổi" description="Tính từ ngày sinh của chủ hộ và thành viên.">
          {loading ? <Skeleton className="h-48" /> : <ShareBars items={data?.byAge || []} />}
        </DashCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DashCard title="Hộ theo khu phố" description="Những khu phố đang có nhiều hộ nhất.">
          {loading ? <Skeleton className="h-48" /> : <ShareBars items={data?.byKhuPho || []} valueKey="hoDan" />}
        </DashCard>
        <DashCard title="Quan hệ thành viên" description="Cơ cấu người trong hộ, không tính chủ hộ.">
          {loading ? <Skeleton className="h-48" /> : <ShareBars items={data?.byRelation || []} />}
        </DashCard>
      </div>

      {isBch ? (
        <DashCard
          title="Dân quân phụ trách"
          description="Số hộ và nhân khẩu theo từng tài khoản."
          action={
            <Link href="/dan-quan" className="text-[13px] font-medium underline underline-offset-4">
              Xem tất cả
            </Link>
          }
        >
          {loading ? (
            <Skeleton className="h-48" />
          ) : !data?.danQuan?.length ? (
            <EmptyState title="Chưa có dân quân" description="Tạo tài khoản dân quân để giao quản lý hộ dân." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[640px] w-full text-left text-sm">
                <thead className="bg-zinc-100/80 text-xs text-zinc-500 dark:bg-white/5">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Dân quân</th>
                    <th className="px-3 py-2.5 font-medium">Khu vực</th>
                    <th className="px-3 py-2.5 font-medium">Hộ</th>
                    <th className="px-3 py-2.5 font-medium">Nhân khẩu</th>
                    <th className="px-3 py-2.5 font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {data.danQuan.map((item) => (
                    <tr key={item._id} className="border-b border-zinc-100 last:border-0 dark:border-white/10">
                      <td className="px-3 py-3">
                        <Link href={`/dan-quan/${item._id}`} className="font-semibold hover:underline">
                          {item.name}
                        </Link>
                        <p className="text-xs text-zinc-500">@{item.username}</p>
                      </td>
                      <td className="px-3 py-3 text-zinc-500">{item.khuVuc || 'Chưa ghi'}</td>
                      <td className="px-3 py-3 tabular-nums">{item.householdCount}</td>
                      <td className="px-3 py-3 tabular-nums">{item.householdCount + item.memberCount}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${item.active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                          {item.active ? 'Hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashCard>
      ) : null}

      <DashCard
        title="Hộ mới cập nhật"
        description="Các hộ vừa tạo hoặc vừa chỉnh sửa."
        action={
          <Link href="/ho-dan" className="text-[13px] font-medium underline underline-offset-4">
            Xem danh sách
          </Link>
        }
      >
        {loading ? (
          <Skeleton className="h-48" />
        ) : !data?.recent.length ? (
          <EmptyState title="Chưa có hộ dân" description="Thêm hộ đầu tiên ở mục Hộ dân." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[720px] w-full text-left text-sm">
              <thead className="bg-zinc-100/80 text-xs text-zinc-500 dark:bg-white/5">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Chủ hộ</th>
                  <th className="px-3 py-2.5 font-medium">Khu phố / địa chỉ</th>
                  <th className="px-3 py-2.5 font-medium">Nhân khẩu</th>
                  <th className="px-3 py-2.5 font-medium">Vị trí</th>
                  {isBch ? <th className="px-3 py-2.5 font-medium">Dân quân</th> : null}
                  <th className="px-3 py-2.5 font-medium">Cập nhật</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((item) => {
                  const manager = managerOf(item.managedBy);
                  const pinned = typeof item.lat === 'number' && typeof item.lng === 'number';
                  return (
                    <tr key={item._id} className="border-b border-zinc-100 last:border-0 dark:border-white/10">
                      <td className="px-3 py-3">
                        <Link href={`/ho-dan/${item._id}`} className="font-semibold hover:underline">
                          {item.hoTen}
                        </Link>
                        <p className="text-xs text-zinc-500">{birthCaption(item)}</p>
                      </td>
                      <td className="px-3 py-3 text-zinc-500">{householdPlace(item)}</td>
                      <td className="px-3 py-3 tabular-nums">{peopleCount(item)}</td>
                      <td className="px-3 py-3">
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${pinned ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-600'}`}>
                          {pinned ? 'Đã ghim' : 'Chưa ghim'}
                        </span>
                      </td>
                      {isBch ? <td className="px-3 py-3 text-zinc-500">{manager?.name || '—'}</td> : null}
                      <td className="px-3 py-3 text-zinc-500">{formatDate(item.updatedAt || item.createdAt) || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DashCard>
    </div>
  );
}

function DashCard({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-white/90 p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_2px_6px_-2px_rgb(0_0_0/0.05)] dark:bg-white/[0.03] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.07)]">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-zinc-500">{description}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function deltaText(now: number, prev: number) {
  if (!prev && !now) return 'Chưa có hộ mới trong tháng';
  if (!prev) return `${now} hộ mới trong tháng này`;
  const delta = ((now - prev) / prev) * 100;
  return `${delta >= 0 ? '+' : ''}${delta.toFixed(0)}% so với tháng trước`;
}
