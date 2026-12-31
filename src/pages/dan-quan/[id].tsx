import HouseholdForm from '@/components/household/HouseholdForm';
import TransferHouseholdModal from '@/components/household/TransferHouseholdModal';
import { Button, EmptyState, inputClass } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { errorMessage, formatDate } from '@/lib/format';
import { openGoogleMaps } from '@/lib/maps';
import {
  Household,
  HouseholdList,
  MilitiaCard,
  birthCaption,
  formatBirthDate,
  householdPlace,
  peopleCount,
} from '@/lib/types';
import { MapPin, Phone, Search, Shield, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useState } from 'react';

export default function DanQuanDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const [profile, setProfile] = useState<MilitiaCard | null>(null);
  const [households, setHouseholds] = useState<Household[]>([]);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [managers, setManagers] = useState<MilitiaCard[]>([]);
  const [transferring, setTransferring] = useState<Household | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [person, items] = await Promise.all([
        api.get<MilitiaCard>(`/users/${id}`),
        loadManagedHouseholds(id),
      ]);
      setProfile(person.data);
      setHouseholds(items);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Không tải được dữ liệu dân quân'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'BCH') {
      router.replace('/');
      return;
    }
    load();
  }, [user, router, load]);

  useEffect(() => {
    if (user?.role !== 'BCH') return;
    api.get<MilitiaCard[]>('/users').then((res) => setManagers(res.data)).catch(() => {});
  }, [user]);

  const filtered = useMemo(() => {
    const q = fold(keyword);
    if (!q) return households;
    return households.filter((item) => fold(householdSearchText(item)).includes(q));
  }, [households, keyword]);

  const groups = useMemo(() => groupByKhuPho(filtered), [filtered]);
  const pinned = households.filter((item) => hasPin(item)).length;
  const noted = households.filter((item) => (item.ghiChu || '').trim()).length;
  const people = households.reduce((sum, item) => sum + peopleCount(item), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#146c3a] dark:text-[#86efac]">
            Dân quân phụ trách
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            {profile?.name || 'Dân quân'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
            {profile
              ? `Các hộ do ${profile.name} đang nắm giữ. Mỗi hộ hiện chủ hộ, thành viên, khu phố và địa chỉ để phân biệt.`
              : 'Hộ dân do dân quân này phụ trách'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => router.push('/dan-quan')}>
            Danh sách
          </Button>
          <Button onClick={() => setOpen(true)} disabled={!profile?.active}>
            Thêm hộ cho dân quân này
          </Button>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {loading && !profile ? <p className="text-sm text-zinc-500">Đang tải...</p> : null}

      {profile ? (
        <section className="rounded-2xl bg-white/90 p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#146c3a] text-white">
                <Shield className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <p className="min-w-0 truncate text-lg font-semibold">{profile.name}</p>
                  <span className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${profile.active ? 'bg-[#e7f6ec] text-[#146c3a]' : 'bg-red-50 text-red-600'}`}>
                    {profile.active ? 'Đang hoạt động' : 'Đã khóa'}
                  </span>
                </div>
                <p className="text-sm text-zinc-500">@{profile.username}</p>
              </div>
            </div>
            <div className="grid min-w-[240px] flex-1 gap-2 text-sm sm:grid-cols-2">
              <Info label="Khu vực phụ trách" value={profile.khuVuc || 'Chưa ghi'} />
              <Info label="Số điện thoại" value={profile.phone || 'Chưa có SĐT'} />
              <Info label="Ngày tạo tài khoản" value={formatDate(profile.createdAt) || '—'} />
              <Info label="Ghi chú tài khoản" value={profile.ghiChu?.trim() || 'Không có'} />
            </div>
          </div>
        </section>
      ) : null}

      {profile ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Hộ đang nắm" value={households.length} hint="Chỉ hộ giao cho người này" />
          <Stat label="Nhân khẩu" value={people} hint={`${profile.memberCount} thành viên trong các hộ`} />
          <Stat label="Đã ghim vị trí" value={pinned} hint={`${households.length - pinned} hộ chưa ghim`} />
          <Stat label="Có ghi chú" value={noted} hint={`${households.length - noted} hộ chưa ghi chú`} />
        </div>
      ) : null}

      <section className="rounded-2xl bg-white/90 p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03]">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight">Hộ dân đang nắm giữ</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {profile ? `${filtered.length}/${households.length} hộ của ${profile.name}` : 'Danh sách hộ'}
            </p>
          </div>
          <label className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              className={`${inputClass} pl-9`}
              placeholder="Tìm chủ hộ, thành viên, khu phố, SĐT"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </label>
        </div>

        {!loading && households.length === 0 && profile ? (
          <EmptyState
            title="Dân quân này chưa có hộ"
            description="Thêm hộ dân và gán cho đúng người phụ trách."
          />
        ) : null}

        {!loading && households.length > 0 && filtered.length === 0 ? (
          <EmptyState title="Không tìm thấy hộ" description="Đổi từ khóa tìm trong các hộ người này đang nắm." />
        ) : null}

        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.name}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{group.name}</p>
                <p className="text-xs text-zinc-500">
                  {group.items.length} hộ · {group.items.reduce((sum, item) => sum + peopleCount(item), 0)} nhân khẩu
                </p>
              </div>
              <div className="grid gap-3">
                {group.items.map((item) => (
                  <HouseholdHoldCard
                    key={item._id}
                    item={item}
                    managerName={profile?.name || ''}
                    onTransfer={() => setTransferring(item)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <HouseholdForm
        open={open}
        onClose={() => setOpen(false)}
        onSaved={load}
        lockManagerId={id}
      />

      <TransferHouseholdModal
        open={Boolean(transferring)}
        household={transferring}
        managers={managers}
        onClose={() => setTransferring(null)}
        onSaved={load}
      />
    </div>
  );
}

function HouseholdHoldCard({
  item,
  managerName,
  onTransfer,
}: {
  item: Household;
  managerName: string;
  onTransfer: () => void;
}) {
  const members = item.members || [];
  return (
    <article className="rounded-2xl border border-black/5 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/ho-dan/${item._id}`} className="text-base font-semibold text-[#146c3a] hover:underline">
            {item.hoTen}
          </Link>
          <p className="mt-1 text-sm text-zinc-500">
            Chủ hộ · {birthCaption(item)} · {peopleCount(item)} nhân khẩu
          </p>
        </div>
        <span className="rounded-full bg-[#e7f6ec] px-2.5 py-1 text-xs font-semibold text-[#146c3a]">
          {managerName ? `Do ${managerName} nắm` : 'Đang phụ trách'}
        </span>
      </div>

      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <p className="flex items-start gap-2 text-zinc-600 dark:text-zinc-300">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#146c3a]" />
          <span>
            <span className="font-medium text-zinc-800 dark:text-zinc-100">{item.khuPho || 'Chưa ghi khu phố'}</span>
            <span className="block text-zinc-500">{item.diaChi}</span>
          </span>
        </p>
        <p className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
          <Phone className="h-4 w-4 shrink-0 text-[#146c3a]" />
          {item.soDienThoai || 'Chưa có SĐT'}
        </p>
      </div>

      <div className="mt-3 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-white/5">
        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          <UserRound className="h-3.5 w-3.5" />
          Người trong hộ
        </p>
        <ul className="space-y-1 text-sm">
          <li>
            <span className="font-medium">{item.hoTen}</span>
            <span className="text-zinc-500"> · Chủ hộ · {formatBirthDate(item) || '—'}</span>
          </li>
          {members.length === 0 ? (
            <li className="text-zinc-500">Chưa có thành viên khác trong hộ.</li>
          ) : (
            members.map((member) => (
              <li key={member._id}>
                <span className="font-medium">{member.hoTen}</span>
                <span className="text-zinc-500">
                  {' '}
                  · {member.quanHe} · {formatBirthDate(member) || '—'}
                  {member.soDienThoai ? ` · ${member.soDienThoai}` : ''}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-md px-2 py-1 font-medium ${hasPin(item) ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-600'}`}>
          {hasPin(item) ? 'Đã ghim vị trí' : 'Chưa ghim vị trí'}
        </span>
        <span className="rounded-md bg-zinc-100 px-2 py-1 text-zinc-600">
          Cập nhật {formatDate(item.updatedAt || item.createdAt) || '—'}
        </span>
        {item.ghiChu?.trim() ? (
          <span className="rounded-md bg-amber-50 px-2 py-1 text-amber-800">Ghi chú: {item.ghiChu}</span>
        ) : (
          <span className="rounded-md bg-zinc-100 px-2 py-1 text-zinc-500">Chưa có ghi chú</span>
        )}
        <button
          type="button"
          className="ml-auto text-[#146c3a] hover:underline"
          onClick={() =>
            openGoogleMaps({
              lat: item.lat,
              lng: item.lng,
              address: householdPlace(item),
            })
          }
        >
          Mở bản đồ
        </button>
        <button type="button" className="font-semibold text-[#146c3a] hover:underline" onClick={onTransfer}>
          Chuyển hộ
        </button>
        <Link href={`/ho-dan/${item._id}`} className="font-semibold text-[#146c3a] hover:underline">
          Xem hộ
        </Link>
      </div>
    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-zinc-50 px-3 py-2 dark:bg-white/5">
      <p className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="rounded-2xl bg-zinc-100/80 p-1.5 dark:bg-white/[0.04]">
      <div className="rounded-xl bg-white px-4 py-3.5 dark:bg-white/[0.06]">
        <p className="text-[13px] text-zinc-500">{label}</p>
        <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight">{value}</p>
      </div>
      <p className="px-2.5 pt-2 pb-1 text-xs text-emerald-700 dark:text-emerald-400">{hint}</p>
    </div>
  );
}

async function loadManagedHouseholds(id: string) {
  const first = await api.get<HouseholdList>('/households', {
    params: { managedBy: id, page: 1, limit: 100 },
  });
  const items = [...first.data.items];
  const pages = Math.ceil((first.data.total || 0) / (first.data.limit || 100));
  for (let page = 2; page <= pages; page += 1) {
    const next = await api.get<HouseholdList>('/households', {
      params: { managedBy: id, page, limit: 100 },
    });
    items.push(...next.data.items);
  }
  return items;
}

function groupByKhuPho(items: Household[]) {
  const map = new Map<string, Household[]>();
  for (const item of items) {
    const name = item.khuPho?.trim() || 'Chưa ghi khu phố';
    map.set(name, [...(map.get(name) || []), item]);
  }
  return [...map.entries()]
    .map(([name, group]) => ({ name, items: group }))
    .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name, 'vi'));
}

function householdSearchText(item: Household) {
  return [
    item.hoTen,
    item.khuPho,
    item.diaChi,
    item.soDienThoai,
    item.ghiChu,
    ...(item.members || []).flatMap((member) => [member.hoTen, member.quanHe, member.soDienThoai]),
  ]
    .filter(Boolean)
    .join(' ');
}

function hasPin(item: Household) {
  return typeof item.lat === 'number' && typeof item.lng === 'number';
}

function fold(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}
