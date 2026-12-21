import HouseholdForm from '@/components/household/HouseholdForm';
import { Button, EmptyState, PageHeader } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { Household, HouseholdList, MilitiaCard, birthYearOf, householdPlace, peopleCount } from '@/lib/types';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useState } from 'react';

export default function DanQuanDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const [profile, setProfile] = useState<MilitiaCard | null>(null);
  const [households, setHouseholds] = useState<Household[]>([]);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [person, list] = await Promise.all([
        api.get<MilitiaCard>(`/users/${id}`),
        api.get<HouseholdList>('/households', {
          params: { managedBy: id, page: 1, limit: 100 },
        }),
      ]);
      setProfile(person.data);
      setHouseholds(list.data.items);
    } catch (err) {
      setError(errorMessage(err, 'Không tải được dữ liệu dân quân'));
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

  return (
    <div>
      <PageHeader
        title={profile?.name || 'Dân quân'}
        description={
          profile
            ? `@${profile.username} · ${profile.khuVuc || 'Chưa ghi khu vực'} · ${profile.phone || 'Chưa có SĐT'}`
            : 'Hộ dân do dân quân này phụ trách'
        }
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => router.push('/dan-quan')}>
              Danh sách
            </Button>
            <Button onClick={() => setOpen(true)} disabled={!profile?.active}>
              Thêm hộ cho dân quân này
            </Button>
          </div>
        }
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      {profile ? (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-white px-3 py-1 ring-1 ring-black/5">
            {profile.householdCount} hộ
          </span>
          <span className="rounded-full bg-white px-3 py-1 ring-1 ring-black/5">
            {profile.householdCount + profile.memberCount} nhân khẩu
          </span>
          <span className={`rounded-full px-3 py-1 ${profile.active ? 'bg-[#e7f6ec] text-[#146c3a]' : 'bg-red-50 text-red-600'}`}>
            {profile.active ? 'Đang hoạt động' : 'Đã khóa'}
          </span>
        </div>
      ) : null}

      {households.length === 0 && profile ? (
        <EmptyState
          title="Dân quân này chưa có hộ"
          description="Thêm hộ dân và gán cho đúng người phụ trách."
        />
      ) : (
        <div className="grid gap-3">
          {households.map((item) => (
            <Link
              key={item._id}
              href={`/ho-dan/${item._id}`}
              className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 hover:ring-[#1f7a45]/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{item.hoTen}</p>
                  <p className="mt-1 text-sm text-zinc-500">
                    Sinh năm {birthYearOf(item) || '—'} · {householdPlace(item)}
                  </p>
                </div>
                <div className="text-right text-sm text-zinc-500">
                  <p>{item.soDienThoai}</p>
                  <p>{peopleCount(item)} nhân khẩu</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <HouseholdForm
        open={open}
        onClose={() => setOpen(false)}
        onSaved={load}
        lockManagerId={id}
      />
    </div>
  );
}
