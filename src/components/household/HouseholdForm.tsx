import BirthDatePicker from '@/components/household/BirthDatePicker';
import PaperNoteSend from '@/components/household/PaperNoteSend';
import LocationPicker from '@/components/household/LocationPicker';
import { Combobox } from '@/components/ui/Combobox';
import { Alert, Button, Field, inputClass, Modal } from '@/components/ui';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { COORD_HINT, formatLatLng, openGoogleMaps, parseLatLng } from '@/lib/maps';
import { Household, KHU_PHO, QUAN_HE, birthYearOf, isBirthDate, managerOf, matchKhuPho } from '@/lib/types';
import { MapPin } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

type DraftMember = {
  hoTen: string;
  ngaySinh: string;
  quanHe: string;
  soDienThoai: string;
};

const emptyMember = (): DraftMember => ({
  hoTen: '',
  ngaySinh: '',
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
  const [ngaySinh, setNgaySinh] = useState('');
  const [khuPho, setKhuPho] = useState('');
  const [diaChi, setDiaChi] = useState('');
  const [toaDo, setToaDo] = useState('');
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
    setNgaySinh(initial?.ngaySinh && isBirthDate(initial.ngaySinh) ? initial.ngaySinh : '');
    setKhuPho(matchKhuPho(initial?.khuPho));
    setDiaChi(initial?.diaChi || '');
    setLat(initial?.lat ?? null);
    setLng(initial?.lng ?? null);
    setToaDo(
      initial?.lat != null && initial?.lng != null
        ? formatLatLng(initial.lat, initial.lng)
        : '',
    );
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
    if (!hoTen.trim() || !diaChi.trim() || !soDienThoai.trim()) {
      setError('Nhập đủ tên, địa chỉ và số điện thoại');
      return;
    }
    if (toaDo.trim() && !parseLatLng(toaDo)) {
      setError(`Vị trí phải theo dạng ${COORD_HINT}`);
      return;
    }
    if (!KHU_PHO.includes(khuPho as (typeof KHU_PHO)[number])) {
      setError('Chọn khu phố trong danh sách');
      return;
    }
    if (!isBirthDate(ngaySinh) && !(initial && birthYearOf(initial))) {
      setError('Nhập hoặc chọn ngày tháng năm sinh chủ hộ');
      return;
    }
    if (showManager && !managedBy) {
      setError('Chọn dân quân phụ trách hộ này');
      return;
    }

    const payload: Record<string, unknown> = {
      hoTen: hoTen.trim(),
      khuPho: khuPho.trim(),
      diaChi: diaChi.trim(),
      soDienThoai: soDienThoai.trim(),
      ghiChu: ghiChu.trim(),
    };
    if (isBirthDate(ngaySinh)) {
      payload.ngaySinh = ngaySinh;
      payload.namSinh = Number(ngaySinh.slice(0, 4));
    }
    const pinned = parseLatLng(toaDo) || (lat != null && lng != null ? { lat, lng } : null);
    if (pinned) {
      payload.lat = pinned.lat;
      payload.lng = pinned.lng;
    }

    if (lockManagerId) payload.managedBy = lockManagerId;
    else if (showManager) payload.managedBy = managedBy;

    if (!initial) {
      const cleaned = members
        .filter((member) => member.hoTen.trim())
        .map((member) => ({
          hoTen: member.hoTen.trim(),
          ngaySinh: member.ngaySinh,
          namSinh: Number(member.ngaySinh.slice(0, 4)),
          quanHe: member.quanHe,
          soDienThoai: member.soDienThoai.trim(),
        }));
      const invalid = cleaned.find((member) => !isBirthDate(member.ngaySinh));
      if (invalid) {
        setError('Nhập hoặc chọn ngày tháng năm sinh thành viên');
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

  const applyCoords = (value: string, openMap = false) => {
    const parsed = parseLatLng(value);
    if (!parsed) return false;
    setLat(parsed.lat);
    setLng(parsed.lng);
    setToaDo(formatLatLng(parsed.lat, parsed.lng));
    setError('');
    if (openMap) setPickerOpen(true);
    return true;
  };

  const openPicker = () => {
    if (toaDo.trim() && !applyCoords(toaDo)) {
      setError(`Vị trí phải theo dạng ${COORD_HINT}`);
      return;
    }
    setPickerOpen(true);
  };

  const openMaps = () => {
    const pinned = parseLatLng(toaDo) || (lat != null && lng != null ? { lat, lng } : null);
    if (pinned) {
      openGoogleMaps({ ...pinned, address: diaChi });
      return;
    }
    openPicker();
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
            <div>
              <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Ngày sinh</p>
              <BirthDatePicker
                value={ngaySinh}
                onChange={setNgaySinh}
                hintYear={initial && !isBirthDate(initial.ngaySinh) ? birthYearOf(initial) : null}
              />
            </div>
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
          <Field label="Địa chỉ">
            <input
              className={inputClass}
              value={diaChi}
              onChange={(e) => setDiaChi(e.target.value)}
              placeholder="Số nhà, tên đường..."
            />
            <span className="mt-1.5 block text-xs text-zinc-500 dark:text-zinc-400">
              Ví dụ: 12 Nguyễn Văn Trỗi
            </span>
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">
              Vị trí trên bản đồ
            </p>
            <p className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">
              Bấm mở bản đồ để ghim. Nếu đã có sẵn vị trí, dán tọa độ dạng {COORD_HINT} để bản đồ tự tới đúng chỗ.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className={inputClass}
                value={toaDo}
                onChange={(e) => {
                  const next = e.target.value;
                  setToaDo(next);
                  const parsed = parseLatLng(next);
                  if (parsed) {
                    setLat(parsed.lat);
                    setLng(parsed.lng);
                  } else if (!next.trim()) {
                    setLat(null);
                    setLng(null);
                  }
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text');
                  if (!parseLatLng(pasted)) return;
                  e.preventDefault();
                  applyCoords(pasted, true);
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  if (!toaDo.trim()) {
                    openPicker();
                    return;
                  }
                  if (!applyCoords(toaDo, true)) {
                    setError(`Vị trí phải theo dạng ${COORD_HINT}`);
                  }
                }}
                placeholder="14.752971, 113.774929"
                inputMode="decimal"
              />
              <button
                type="button"
                onClick={openPicker}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#e7f6ec] px-3 py-2.5 text-sm font-semibold text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]"
              >
                <MapPin className="h-4 w-4" />
                Mở bản đồ ghim
              </button>
            </div>
            {parseLatLng(toaDo) ? (
              <button
                type="button"
                onClick={openMaps}
                className="mt-2 flex w-full items-start gap-3 rounded-2xl border border-white/60 bg-white/80 p-3 text-left shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/5"
              >
                <span className="mt-0.5 rounded-xl bg-[#e7f6ec] p-2 text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]">
                  <MapPin className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">
                    Đã ghim {toaDo.trim()}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                    Bấm để mở Google Maps đúng vị trí này
                  </span>
                </span>
              </button>
            ) : (
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Chưa ghim vị trí. Có thể lưu hộ trước, rồi ghim sau.
              </p>
            )}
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
                    <div key={index} className="space-y-2 rounded-xl bg-white p-2 dark:bg-white/5">
                      <input className={inputClass} placeholder="Họ tên" value={member.hoTen} onChange={(e) => updateMember(index, { hoTen: e.target.value })} />
                      <BirthDatePicker
                        value={member.ngaySinh}
                        onChange={(ngaySinh) => updateMember(index, { ngaySinh })}
                      />
                      <div className="grid gap-2 sm:grid-cols-[150px_1fr_auto]">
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
          setToaDo(formatLatLng(place.lat, place.lng));
        }}
      />
    </>
  );

  function updateMember(index: number, patch: Partial<DraftMember>) {
    setMembers((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
}
