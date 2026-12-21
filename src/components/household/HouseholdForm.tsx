import { Alert, Button, Field, inputClass, Modal } from '@/components/ui';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { Household, QUAN_HE, managerOf } from '@/lib/types';
import { FormEvent, useEffect, useState } from 'react';

type DraftMember = {
  hoTen: string;
  tuoi: string;
  quanHe: string;
  soDienThoai: string;
};

const emptyMember = (): DraftMember => ({
  hoTen: '',
  tuoi: '',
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
  const [tuoi, setTuoi] = useState('');
  const [diaChi, setDiaChi] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [managedBy, setManagedBy] = useState('');
  const [members, setMembers] = useState<DraftMember[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setHoTen(initial?.hoTen || '');
    setTuoi(initial ? String(initial.tuoi) : '');
    setDiaChi(initial?.diaChi || '');
    setSoDienThoai(initial?.soDienThoai || '');
    setGhiChu(initial?.ghiChu || '');
    setManagedBy(
      lockManagerId ||
        managerOf(initial?.managedBy || '')?._id ||
        (typeof initial?.managedBy === 'string' ? initial.managedBy : '') ||
        '',
    );
    setMembers([]);
  }, [open, initial, lockManagerId]);

  const showManager = Boolean(managers) && !lockManagerId;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const age = Number(tuoi);
    if (!hoTen.trim() || !diaChi.trim() || !soDienThoai.trim()) {
      setError('Nhập đủ tên, địa chỉ và số điện thoại');
      return;
    }
    if (!Number.isInteger(age) || age < 0 || age > 130) {
      setError('Tuổi chủ hộ phải là số từ 0 đến 130');
      return;
    }
    if (showManager && !managedBy) {
      setError('Chọn dân quân phụ trách hộ này');
      return;
    }

    const payload: Record<string, unknown> = {
      hoTen: hoTen.trim(),
      tuoi: age,
      diaChi: diaChi.trim(),
      soDienThoai: soDienThoai.trim(),
      ghiChu: ghiChu.trim(),
    };

    if (lockManagerId) payload.managedBy = lockManagerId;
    else if (showManager) payload.managedBy = managedBy;

    if (!initial) {
      const cleaned = members
        .filter((member) => member.hoTen.trim())
        .map((member) => ({
          hoTen: member.hoTen.trim(),
          tuoi: Number(member.tuoi),
          quanHe: member.quanHe,
          soDienThoai: member.soDienThoai.trim(),
        }));
      const invalid = cleaned.find(
        (member) =>
          !Number.isInteger(member.tuoi) || member.tuoi < 0 || member.tuoi > 130,
      );
      if (invalid) {
        setError('Tuổi thành viên phải là số từ 0 đến 130');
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

  return (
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
          <Field label="Tuổi">
            <input className={inputClass} inputMode="numeric" value={tuoi} onChange={(e) => setTuoi(e.target.value)} />
          </Field>
          <Field label="Địa chỉ">
            <input className={inputClass} value={diaChi} onChange={(e) => setDiaChi(e.target.value)} />
          </Field>
          <Field label="Số điện thoại">
            <input className={inputClass} value={soDienThoai} onChange={(e) => setSoDienThoai(e.target.value)} />
          </Field>
        </div>
        {showManager ? (
          <Field label="Dân quân phụ trách">
            <select className={inputClass} value={managedBy} onChange={(e) => setManagedBy(e.target.value)}>
              <option value="">Chọn dân quân</option>
              {(managers || [])
                .filter((item) => item.active || item._id === managedBy)
                .map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name} ({item.username})
                  </option>
                ))}
            </select>
          </Field>
        ) : null}
        <Field label="Ghi chú">
          <textarea className={inputClass} rows={2} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} />
        </Field>

        {!initial ? (
          <div className="rounded-2xl bg-zinc-50 p-3">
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
                  <div key={index} className="grid gap-2 sm:grid-cols-[1.4fr_80px_130px_1fr_auto]">
                    <input className={inputClass} placeholder="Họ tên" value={member.hoTen} onChange={(e) => updateMember(index, { hoTen: e.target.value })} />
                    <input className={inputClass} placeholder="Tuổi" inputMode="numeric" value={member.tuoi} onChange={(e) => updateMember(index, { tuoi: e.target.value })} />
                    <select className={inputClass} value={member.quanHe} onChange={(e) => updateMember(index, { quanHe: e.target.value })}>
                      {QUAN_HE.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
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
  );

  function updateMember(index: number, patch: Partial<DraftMember>) {
    setMembers((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
}
