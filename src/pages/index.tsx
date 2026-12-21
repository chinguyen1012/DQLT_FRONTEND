import { EmptyState, PageHeader } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { Household, MilitiaCard, managerOf, peopleCount } from '@/lib/types';
import { Home, Shield, UserRound, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type Overview = {
  hoDan: number;
  thanhVien: number;
  nhanKhau: number;
  danQuanCount?: number;
  recent: Household[];
  danQuan?: MilitiaCard[];
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api
      .get<Overview>('/stats')
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)));
  }, [user]);

  const isBch = user?.role === 'BCH';
  const cards = [
    isBch
      ? { label: 'Dân quân', value: data?.danQuanCount ?? 0, icon: Users }
      : { label: 'Hộ đang phụ trách', value: data?.hoDan ?? 0, icon: Home },
    { label: 'Hộ dân', value: data?.hoDan ?? 0, icon: Home },
    { label: 'Nhân khẩu', value: data?.nhanKhau ?? 0, icon: UserRound },
  ];
  if (!isBch) cards.shift();

  return (
    <div>
      <PageHeader
        title={isBch ? 'Ban Chỉ Huy' : 'Hộ dân của tôi'}
        description={
          isBch
            ? 'Xem toàn bộ dân quân và hộ dân. Bấm vào một dân quân để xem các hộ người đó quản lý.'
            : 'Chỉ hiển thị những hộ do tài khoản này thêm và phụ trách.'
        }
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      <div className={`grid gap-3 ${isBch ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-500">{card.label}</p>
                <div className="rounded-xl bg-[#e7f6ec] p-2 text-[#146c3a]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold">{card.value}</p>
            </div>
          );
        })}
      </div>

      {isBch ? (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Dân quân</h2>
            <Link href="/dan-quan" className="text-sm font-semibold text-[#146c3a]">
              Quản lý tài khoản
            </Link>
          </div>
          {data && data.danQuan?.length === 0 ? (
            <EmptyState
              title="Chưa có dân quân"
              description="Tạo tài khoản dân quân để giao quản lý hộ dân."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {(data?.danQuan || []).map((item) => (
                <Link
                  key={item._id}
                  href={`/dan-quan/${item._id}`}
                  className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:ring-[#1f7a45]/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-sm text-zinc-500">@{item.username}</p>
                    </div>
                    <Shield className="h-4 w-4 text-[#1f7a45]" />
                  </div>
                  <p className="mt-3 text-sm text-zinc-600">
                    {item.khuVuc || 'Chưa ghi khu vực'} · {item.phone || 'Chưa có SĐT'}
                  </p>
                  <div className="mt-3 flex gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-[#e7f6ec] px-2.5 py-1 text-[#146c3a]">
                      {item.householdCount} hộ
                    </span>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-zinc-600">
                      {item.householdCount + item.memberCount} nhân khẩu
                    </span>
                    {!item.active ? (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-600">Đã khóa</span>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">Hộ mới cập nhật</h2>
          <Link href="/ho-dan" className="text-sm font-semibold text-[#146c3a]">
            Xem danh sách
          </Link>
        </div>
        {data && data.recent.length === 0 ? (
          <EmptyState title="Chưa có hộ dân" description="Thêm hộ đầu tiên ở mục Hộ dân." />
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
            {(data?.recent || []).map((item) => {
              const manager = managerOf(item.managedBy);
              return (
                <Link
                  key={item._id}
                  href={`/ho-dan/${item._id}`}
                  className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3 last:border-0 hover:bg-zinc-50"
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
      </section>
    </div>
  );
}
