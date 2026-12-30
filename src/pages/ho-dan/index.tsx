import HouseholdForm from '@/components/household/HouseholdForm';
import TransferHouseholdModal from '@/components/household/TransferHouseholdModal';
import { Combobox } from '@/components/ui/Combobox';
import { PageSizeSelect, type PageSize } from '@/components/ui/PageSizeSelect';
import { Alert, Button, EmptyState, Modal, PageHeader, inputClass } from '@/components/ui';
import { openGoogleMaps } from '@/lib/maps';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import {
  Household,
  HouseholdList,
  KHU_PHO,
  MilitiaCard,
  formatBirthDate,
  householdPlace,
  managerOf,
  matchKhuPho,
  peopleCount,
} from '@/lib/types';
import { ArrowRightLeft, Eye, Pencil, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';

export default function HoDanPage() {
  const { user } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [managedBy, setManagedBy] = useState('');
  const [khuPho, setKhuPho] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [data, setData] = useState<HouseholdList | null>(null);
  const [managers, setManagers] = useState<MilitiaCard[]>([]);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Household | null>(null);
  const [removing, setRemoving] = useState<Household | null>(null);
  const [transferring, setTransferring] = useState<Household | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get<HouseholdList>('/households', {
        params: {
          q: search || undefined,
          managedBy: user.role === 'BCH' && managedBy ? managedBy : undefined,
          khuPho: khuPho || undefined,
          page,
          limit: pageSize,
        },
      });
      setData(res.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Không tải được danh sách hộ dân'));
    }
  }, [user, search, managedBy, khuPho, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user?.role !== 'BCH') return;
    api.get<MilitiaCard[]>('/users').then((res) => setManagers(res.data)).catch(() => {});
  }, [user]);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(keyword.trim());
  };

  const remove = async () => {
    if (!removing) return;
    try {
      setSaving(true);
      setFormError('');
      await api.delete(`/households/${removing._id}`);
      setRemoving(null);
      load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / (data?.limit || pageSize)));
  const isBch = user?.role === 'BCH';

  return (
    <div>
      <PageHeader
        title="Hộ dân"
        description={
          isBch
            ? 'Toàn bộ hộ trong đơn vị. Có thể lọc theo dân quân phụ trách và khu phố.'
            : 'Những hộ do bạn thêm và đang phụ trách. Có thể lọc theo khu phố.'
        }
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            disabled={isBch && managers.filter((item) => item.active).length === 0}
          >
            Thêm hộ dân
          </Button>
        }
      />

      <form onSubmit={onSearch} className="mb-4 flex flex-col gap-2 lg:flex-row lg:flex-wrap">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Tìm tên, địa chỉ, số điện thoại"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
        <Combobox
          className="lg:w-56"
          value={khuPho}
          placeholder="Tất cả khu phố"
          searchable
          searchPlaceholder="Tìm khu phố"
          onChange={(value) => {
            setKhuPho(value);
            setPage(1);
          }}
          options={[
            { value: '', label: 'Tất cả khu phố' },
            ...KHU_PHO.map((item) => ({ value: item, label: item })),
          ]}
        />
        {isBch ? (
          <Combobox
            className="lg:w-56"
            value={managedBy}
            placeholder="Tất cả dân quân"
            searchable
            searchPlaceholder="Tìm tên dân quân"
            onChange={(value) => {
              setManagedBy(value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'Tất cả dân quân' },
              ...managers.map((item) => ({
                value: item._id,
                label: item.name,
                hint: `@${item.username}`,
              })),
            ]}
          />
        ) : null}
        <Button type="submit" variant="ghost">Tìm</Button>
      </form>

      {isBch && managers.length === 0 ? (
        <p className="mb-4 text-sm text-zinc-500">
          Chưa có dân quân. Hãy tạo tài khoản ở mục Dân quân trước khi thêm hộ.
        </p>
      ) : null}
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      {data && data.items.length === 0 ? (
        <EmptyState
          title="Không có hộ dân"
          description="Đổi từ khóa, khu phố hoặc thêm hộ mới."
        />
      ) : null}

      {data && data.items.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          <table className="min-w-[920px] w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Chủ hộ</th>
                <th className="px-4 py-3 font-semibold">Ngày sinh</th>
                <th className="px-4 py-3 font-semibold">Khu phố</th>
                <th className="px-4 py-3 font-semibold">Địa chỉ</th>
                <th className="px-4 py-3 font-semibold">SĐT</th>
                <th className="px-4 py-3 font-semibold">Nhân khẩu</th>
                {isBch ? <th className="px-4 py-3 font-semibold">Dân quân</th> : null}
                <th className="px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => {
                const manager = managerOf(item.managedBy);
                return (
                  <tr key={item._id} className="border-t border-zinc-100">
                    <td className="px-4 py-3">
                      <Link href={`/ho-dan/${item._id}`} className="font-semibold text-[#146c3a] hover:underline">
                        {item.hoTen}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{formatBirthDate(item) || '—'}</td>
                    <td className="px-4 py-3">{matchKhuPho(item.khuPho) || item.khuPho || '—'}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="text-left text-[#146c3a] hover:underline"
                        onClick={() =>
                          openGoogleMaps({
                            lat: item.lat,
                            lng: item.lng,
                            address: householdPlace(item),
                          })
                        }
                      >
                        {item.diaChi}
                      </button>
                      {item.ghiChu ? (
                        <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{item.ghiChu}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.soDienThoai}</td>
                    <td className="px-4 py-3">{peopleCount(item)}</td>
                    {isBch ? (
                      <td className="px-4 py-3">
                        {manager ? (
                          <Link href={`/dan-quan/${manager._id}`} className="hover:underline">
                            {manager.name}
                          </Link>
                        ) : '—'}
                      </td>
                    ) : null}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/ho-dan/${item._id}`}
                          className="rounded-lg p-2 text-[#146c3a] hover:bg-[#e7f6ec]"
                          aria-label="Xem chi tiết"
                          title="Xem chi tiết"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        {isBch ? (
                          <button
                            type="button"
                            className="rounded-lg p-2 text-zinc-500 hover:bg-[#e7f6ec] hover:text-[#146c3a]"
                            onClick={() => setTransferring(item)}
                            aria-label="Chuyển hộ"
                            title="Chuyển hộ"
                          >
                            <ArrowRightLeft className="h-4 w-4" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
                          onClick={() => {
                            setEditing(item);
                            setOpen(true);
                          }}
                          aria-label="Sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600"
                          onClick={() => {
                            setRemoving(item);
                            setFormError('');
                          }}
                          aria-label="Xóa"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {data && data.total > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex flex-wrap items-center gap-2 text-zinc-500">
            <p>{data.total} hộ</p>
            <PageSizeSelect
              value={pageSize}
              onChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
            <p>dòng/trang</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Trước
            </Button>
            <span>
              {page}/{totalPages}
            </span>
            <Button variant="ghost" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>
              Sau
            </Button>
          </div>
        </div>
      ) : null}

      <HouseholdForm
        open={open}
        initial={editing}
        managers={isBch ? managers : undefined}
        onClose={() => setOpen(false)}
        onSaved={load}
      />

      <TransferHouseholdModal
        open={Boolean(transferring)}
        household={transferring}
        managers={managers}
        onClose={() => setTransferring(null)}
        onSaved={load}
      />

      <Modal open={Boolean(removing)} title="Xóa hộ dân" onClose={() => setRemoving(null)}>
        <div className="space-y-3">
          {formError ? <Alert>{formError}</Alert> : null}
          <p className="text-sm text-zinc-600">
            Xóa hộ của <b>{removing?.hoTen}</b> cùng toàn bộ thành viên trong hộ.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRemoving(null)}>Hủy</Button>
            <Button variant="danger" disabled={saving} onClick={remove}>Xóa</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
