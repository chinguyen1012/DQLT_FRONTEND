import PaperNoteSend from '@/components/household/PaperNoteSend';
import LocationPicker from '@/components/household/LocationPicker';
import { Combobox } from '@/components/ui/Combobox';
import { Alert, Button, Field, inputClass, Modal } from '@/components/ui';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { openGoogleMaps } from '@/lib/maps';
import { Household, KHU_PHO, QUAN_HE, birthYearOf, isBirthYear, managerOf, matchKhuPho } from '@/lib/types';
import { MapPin } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

type DraftMember = {
  hoTen: string;
  namSinh: string;
  quanHe: string;
  soDienThoai: string;
};

const emptyMember = (): DraftMember => ({
  hoTen: '',
  namSinh: '',
  quanHe: 'Con',
  soDienThoai: '',
});

export default function HouseholdForm({
  open,
  onClose,
  onSaved,
  initial,
  managers,
  lockManagerId,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial?: Household | null;
  managers?: Array<{ _id: string; name: string; username: string; active?: boolean }>;
  lockManagerId?: string;
}) {
  const [hoTen, setHoTen] = useState('');
  const [namSinh, setNamSinh] = useState('');
  const [khuPho, setKhuPho] = useState('');
  const [diaChi, setDiaChi] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [soDienThoai, setSoDienThoai] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [noteSent, setNoteSent] = useState(false);
  const [managedBy, setManagedBy] = useState('');
  const [members, setMembers] = useState<DraftMember[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setHoTen(initial?.hoTen || '');
    setNamSinh(initial ? String(birthYearOf(initial) || '') : '');
    setKhuPho(matchKhuPho(initial?.khuPho));
    setDiaChi(initial?.diaChi || '');
    setLat(initial?.lat ?? null);
    setLng(initial?.lng ?? null);
    setSoDienThoai(initial?.soDienThoai || '');
    setGhiChu(initial?.ghiChu || '');
    setNoteSent(Boolean(initial?.ghiChu));
    setManagedBy(
      lockManagerId ||
        managerOf(initial?.managedBy || '')?._id ||
        (typeof initial?.managedBy === 'string' ? initial.managedBy : '') ||
        '',
    );
    setMembers([]);
    setPickerOpen(false);
  }, [open, initial, lockManagerId]);

  const showManager = Boolean(managers) && !lockManagerId;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const year = Number(namSinh);
    if (!hoTen.trim() || !diaChi.trim() || !soDienThoai.trim()) {
      setError('Nhập đủ tên, địa chỉ và số điện thoại');
      return;
    }
    if (!KHU_PHO.includes(khuPho as (typeof KHU_PHO)[number])) {
      setError('Chọn khu phố trong danh sách');
      return;
    }
    if (!isBirthYear(year)) {
      setError('Năm sinh chủ hộ phải từ 1900 đến năm hiện tại');
      return;
    }
    if (showManager && !managedBy) {
      setError('Chọn dân quân phụ trách hộ này');
      return;
    }

    const payload: Record<string, unknown> = {
      hoTen: hoTen.trim(),
      namSinh: year,
      khuPho: khuPho.trim(),
      diaChi: diaChi.trim(),
      soDienThoai: soDienThoai.trim(),
      ghiChu: ghiChu.trim(),
    };
    if (lat != null && lng != null) {
      payload.lat = lat;
      payload.lng = lng;
    }

    if (lockManagerId) payload.managedBy = lockManagerId;
    else if (showManager) payload.managedBy = managedBy;

    if (!initial) {
      const cleaned = members
        .filter((member) => member.hoTen.trim())
        .map((member) => ({
          hoTen: member.hoTen.trim(),
          namSinh: Number(member.namSinh),
          quanHe: member.quanHe,
          soDienThoai: member.soDienThoai.trim(),
        }));
      const invalid = cleaned.find((member) => !isBirthYear(member.namSinh));
      if (invalid) {
        setError('Năm sinh thành viên phải từ 1900 đến năm hiện tại');
        return;
      }
      payload.members = cleaned;
    }

    try {
      setSaving(true);
      setError('');
      if (initial) await api.put(`/households/${initial._id}`, payload);
      else await api.post('/households', payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Không lưu được hộ dân'));
    } finally {
      setSaving(false);
    }
  };

  const openMaps = async () => {
    if (lat != null && lng != null) {
      openGoogleMaps({ lat, lng, address: diaChi });
      return;
    }
    if (diaChi.trim().length < 3) {
      setPickerOpen(true);
      return;
    }
    try {
      const res = await api.get<Array<{ label: string; lat: number; lng: number }>>(
        '/geo/search',
        { params: { q: diaChi.trim() } },
      );
      const first = res.data[0];
      if (first) {
        setLat(first.lat);
        setLng(first.lng);
        openGoogleMaps(first);
        return;
      }
    } catch {
      // Fall through to the pin picker when lookup fails.
    }
    setPickerOpen(true);
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        wide
        title={initial ? 'Sửa hộ dân' : 'Thêm hộ dân'}
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? <Alert>{error}</Alert> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tên chủ hộ">
              <input className={inputClass} value={hoTen} onChange={(e) => setHoTen(e.target.value)} />
            </Field>
            <Field label="Năm sinh">
              <input
                className={inputClass}
                inputMode="numeric"
                placeholder="1990"
                value={namSinh}
                onChange={(e) => setNamSinh(e.target.value)}
              />
            </Field>
            <Field label="Số điện thoại">
              <input className={inputClass} value={soDienThoai} onChange={(e) => setSoDienThoai(e.target.value)} />
            </Field>
            <div>
              <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Khu phố</p>
              <Combobox
                value={khuPho}
                onChange={setKhuPho}
                placeholder="Chọn khu phố"
                searchable
                searchPlaceholder="Tìm khu phố"
                options={KHU_PHO.map((item) => ({ value: item, label: item }))}
              />
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Địa chỉ</p>
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  value={diaChi}
                  onChange={(e) => {
                    setDiaChi(e.target.value);
                    setLat(null);
                    setLng(null);
                  }}
                  placeholder="Nhập địa chỉ, rồi ghim vị trí"
                />
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#e7f6ec] px-3 text-sm font-semibold text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]"
                >
                  <MapPin className="h-4 w-4" />
                  Ghim
                </button>
              </div>
              {diaChi.trim() ? (
                <button
                  type="button"
                  onClick={() => void openMaps()}
                  className="flex w-full items-start gap-3 rounded-2xl border border-white/60 bg-white/80 p-3 text-left shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/5"
                >
                  <span className="mt-0.5 rounded-xl bg-[#e7f6ec] p-2 text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{diaChi}</span>
                    <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                      {lat != null && lng != null
                        ? `Đã ghim ${lat.toFixed(5)}, ${lng.toFixed(5)} · Bấm để mở Google Maps`
                        : 'Bấm để tìm vị trí và mở Google Maps'}
                    </span>
                  </span>
                </button>
              ) : null}
            </div>
          </div>
          {showManager ? (
            <div>
              <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Dân quân phụ trách</p>
              <Combobox
                value={managedBy}
                onChange={setManagedBy}
                placeholder="Chọn dân quân"
                searchable
                searchPlaceholder="Tìm tên dân quân"
                options={(managers || [])
                  .filter((item) => item.active || item._id === managedBy)
                  .map((item) => ({
                    value: item._id,
                    label: item.name,
                    hint: `@${item.username}`,
                  }))}
              />
            </div>
          ) : null}
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Ghi chú</p>
            <PaperNoteSend
              value={ghiChu}
              onChange={setGhiChu}
              sent={noteSent}
              onSent={setNoteSent}
              savedHint={
                initial
                  ? 'Ghi chú đã được lưu vào hồ sơ hộ.'
                  : 'Ghi chú sẽ được lưu cùng hộ khi bấm Lưu hộ dân.'
              }
              onCommit={
                initial
                  ? async (note) => {
                      await api.put(`/households/${initial._id}`, { ghiChu: note });
                      onSaved();
                    }
                  : undefined
              }
            />
          </div>

          {!initial ? (
            <div className="rounded-2xl bg-zinc-50 p-3 dark:bg-white/5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold">Thành viên trong hộ</p>
                <button
                  type="button"
                  className="text-sm font-semibold text-[#146c3a]"
                  onClick={() => setMembers((prev) => [...prev, emptyMember()])}
                >
                  Thêm dòng
                </button>
              </div>
              {members.length === 0 ? (
                <p className="text-sm text-zinc-500">Có thể thêm sau, tại trang chi tiết hộ.</p>
              ) : (
                <div className="space-y-2">
                  {members.map((member, index) => (
                    <div key={index} className="grid gap-2 sm:grid-cols-[1.4fr_100px_150px_1fr_auto]">
                      <input className={inputClass} placeholder="Họ tên" value={member.hoTen} onChange={(e) => updateMember(index, { hoTen: e.target.value })} />
                      <input className={inputClass} placeholder="Năm sinh" inputMode="numeric" value={member.namSinh} onChange={(e) => updateMember(index, { namSinh: e.target.value })} />
                      <Combobox
                        value={member.quanHe}
                        onChange={(quanHe) => updateMember(index, { quanHe })}
                        options={QUAN_HE.map((item) => ({ value: item, label: item }))}
                      />
                      <input className={inputClass} placeholder="SĐT" value={member.soDienThoai} onChange={(e) => updateMember(index, { soDienThoai: e.target.value })} />
                      <button type="button" className="text-sm text-red-600" onClick={() => setMembers((prev) => prev.filter((_, i) => i !== index))}>
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu hộ dân'}</Button>
          </div>
        </form>
      </Modal>
      <LocationPicker
        open={pickerOpen}
        address={diaChi}
        lat={lat}
        lng={lng}
        onClose={() => setPickerOpen(false)}
        onConfirm={(place) => {
          setDiaChi((current) => current.trim() || place.label);
          setLat(place.lat);
          setLng(place.lng);
        }}
      />
    </>
  );

  function updateMember(index: number, patch: Partial<DraftMember>) {
    setMembers((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
}
