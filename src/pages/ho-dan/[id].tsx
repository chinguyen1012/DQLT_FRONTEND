import HouseholdForm from '@/components/household/HouseholdForm';
import PaperNoteSend from '@/components/household/PaperNoteSend';
import { Combobox } from '@/components/ui/Combobox';
import { Alert, Button, Field, Modal, PageHeader, inputClass } from '@/components/ui';
import { openGoogleMaps } from '@/lib/maps';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { errorMessage, formatDate } from '@/lib/format';
import { Household, Member, MilitiaCard, QUAN_HE, birthYearOf, householdPlace, isBirthYear, managerOf, peopleCount } from '@/lib/types';
import { Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FormEvent, useCallback, useEffect, useState } from 'react';

const emptyMember = {
  hoTen: '',
  namSinh: '',
  quanHe: 'Con',
  soDienThoai: '',
};

export default function HoDanDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const [household, setHousehold] = useState<Household | null>(null);
  const [managers, setManagers] = useState<MilitiaCard[]>([]);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memberForm, setMemberForm] = useState(emptyMember);
  const [memberError, setMemberError] = useState('');
  const [removingMember, setRemovingMember] = useState<Member | null>(null);
  const [removingHouse, setRemovingHouse] = useState(false);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');
  const [noteSent, setNoteSent] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<Household>(`/households/${id}`);
      setHousehold(res.data);
      setNote(res.data.ghiChu || '');
      setNoteSent(Boolean(res.data.ghiChu));
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Không tải được hộ dân'));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user?.role !== 'BCH') return;
    api.get<MilitiaCard[]>('/users').then((res) => setManagers(res.data)).catch(() => {});
  }, [user]);

  const openMember = (member?: Member) => {
    setEditingMember(member || null);
    setMemberForm(
      member
        ? {
            hoTen: member.hoTen,
            namSinh: String(birthYearOf(member) || ''),
            quanHe: member.quanHe,
            soDienThoai: member.soDienThoai || '',
          }
        : emptyMember,
    );
    setMemberError('');
    setMemberOpen(true);
  };

  const saveMember = async (event: FormEvent) => {
    event.preventDefault();
    const namSinh = Number(memberForm.namSinh);
    if (!memberForm.hoTen.trim()) {
      setMemberError('Nhập họ tên thành viên');
      return;
    }
    if (!isBirthYear(namSinh)) {
      setMemberError('Năm sinh phải từ 1900 đến năm hiện tại');
      return;
    }
    const payload = {
      hoTen: memberForm.hoTen.trim(),
      namSinh,
      quanHe: memberForm.quanHe,
      soDienThoai: memberForm.soDienThoai.trim(),
    };
    try {
      setSaving(true);
      setMemberError('');
      if (editingMember) {
        await api.put(`/households/${id}/members/${editingMember._id}`, payload);
      } else {
        await api.post(`/households/${id}/members`, payload);
      }
      setMemberOpen(false);
      load();
    } catch (err) {
      setMemberError(errorMessage(err, 'Không lưu được thành viên'));
    } finally {
      setSaving(false);
    }
  };

  const deleteMember = async () => {
    if (!removingMember) return;
    try {
      setSaving(true);
      await api.delete(`/households/${id}/members/${removingMember._id}`);
      setRemovingMember(null);
      load();
    } catch (err) {
      setMemberError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteHouse = async () => {
    try {
      setSaving(true);
      await api.delete(`/households/${id}`);
      router.push('/ho-dan');
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  const manager = household ? managerOf(household.managedBy) : null;

  return (
    <div>
      <PageHeader
        title={household?.hoTen || 'Hộ dân'}
        description={household ? `Sinh năm ${birthYearOf(household) || '—'} · ${peopleCount(household)} nhân khẩu` : ''}
        action={
          household ? (
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => router.push('/ho-dan')}>Danh sách</Button>
              <Button variant="soft" onClick={() => setEditOpen(true)}>Sửa hộ</Button>
              <Button variant="danger" onClick={() => setRemovingHouse(true)}>Xóa hộ</Button>
            </div>
          ) : null
        }
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      {!household && !error ? <p className="text-sm text-zinc-500">Đang tải...</p> : null}

      {household ? (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <Info label="Năm sinh" value={birthYearOf(household) || '—'} />
            <Info label="Khu phố" value={household.khuPho || '—'} />
            <Info
              label="Địa chỉ"
              value={
                <button
                  type="button"
                  className="text-left text-[#146c3a] hover:underline"
                  onClick={() =>
                    openGoogleMaps({
                      lat: household.lat,
                      lng: household.lng,
                      address: householdPlace(household),
                    })
                  }
                >
                  {household.diaChi}
                </button>
              }
            />
            <Info label="Số điện thoại" value={household.soDienThoai} />
            <Info
              label="Dân quân phụ trách"
              value={
                manager ? (
                  user?.role === 'BCH' ? (
                    <Link href={`/dan-quan/${manager._id}`} className="font-semibold text-[#146c3a] hover:underline">
                      {manager.name}
                    </Link>
                  ) : (
                    manager.name
                  )
                ) : (
                  '—'
                )
              }
            />
            <Info label="Ngày tạo" value={formatDate(household.createdAt) || '—'} />
          </div>
          <div className="mt-4">
            <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Ghi chú</p>
            <PaperNoteSend
              value={note}
              onChange={setNote}
              sent={noteSent}
              onSent={setNoteSent}
              savedHint="Ghi chú đã được lưu vào hồ sơ hộ."
              onCommit={async (nextNote) => {
                await api.put(`/households/${household._id}`, { ghiChu: nextNote });
                await load();
              }}
            />
          </div>

          <div className="mt-6 mb-3 flex items-center justify-between">
            <h2 className="font-bold">Thành viên trong hộ</h2>
            <Button onClick={() => openMember()}>Thêm thành viên</Button>
          </div>
          {household.members.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-8 text-center text-sm text-zinc-500">
              Chưa có thành viên ngoài chủ hộ.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              <table className="min-w-[640px] w-full text-left text-sm">
                <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Họ tên</th>
                    <th className="px-4 py-3 font-semibold">Năm sinh</th>
                    <th className="px-4 py-3 font-semibold">Quan hệ</th>
                    <th className="px-4 py-3 font-semibold">SĐT</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {household.members.map((member) => (
                    <tr key={member._id} className="border-t border-zinc-100">
                      <td className="px-4 py-3 font-medium">{member.hoTen}</td>
                      <td className="px-4 py-3">{birthYearOf(member) || '—'}</td>
                      <td className="px-4 py-3">{member.quanHe}</td>
                      <td className="px-4 py-3">{member.soDienThoai || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" onClick={() => openMember(member)} aria-label="Sửa thành viên">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600" onClick={() => { setRemovingMember(member); setMemberError(''); }} aria-label="Xóa thành viên">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}

      <HouseholdForm
        open={editOpen}
        initial={household}
        managers={user?.role === 'BCH' ? managers : undefined}
        onClose={() => setEditOpen(false)}
        onSaved={load}
      />

      <Modal open={memberOpen} title={editingMember ? 'Sửa thành viên' : 'Thêm thành viên'} onClose={() => setMemberOpen(false)}>
        <form onSubmit={saveMember} className="space-y-3">
          {memberError ? <Alert>{memberError}</Alert> : null}
          <Field label="Họ tên">
            <input className={inputClass} value={memberForm.hoTen} onChange={(e) => setMemberForm({ ...memberForm, hoTen: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Năm sinh">
              <input className={inputClass} inputMode="numeric" placeholder="1990" value={memberForm.namSinh} onChange={(e) => setMemberForm({ ...memberForm, namSinh: e.target.value })} />
            </Field>
            <div>
              <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Quan hệ với chủ hộ</p>
              <Combobox
                value={memberForm.quanHe}
                onChange={(quanHe) => setMemberForm({ ...memberForm, quanHe })}
                options={QUAN_HE.map((item) => ({ value: item, label: item }))}
              />
            </div>
          </div>
          <Field label="Số điện thoại">
            <input className={inputClass} value={memberForm.soDienThoai} onChange={(e) => setMemberForm({ ...memberForm, soDienThoai: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setMemberOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={saving}>Lưu</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(removingMember)} title="Xóa thành viên" onClose={() => setRemovingMember(null)}>
        <div className="space-y-3">
          {memberError ? <Alert>{memberError}</Alert> : null}
          <p className="text-sm text-zinc-600">Xóa {removingMember?.hoTen} khỏi hộ.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRemovingMember(null)}>Hủy</Button>
            <Button variant="danger" disabled={saving} onClick={deleteMember}>Xóa</Button>
          </div>
        </div>
      </Modal>

      <Modal open={removingHouse} title="Xóa hộ dân" onClose={() => setRemovingHouse(false)}>
        <div className="space-y-3">
          <p className="text-sm text-zinc-600">Xóa hộ {household?.hoTen} và toàn bộ thành viên.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRemovingHouse(false)}>Hủy</Button>
            <Button variant="danger" disabled={saving} onClick={deleteHouse}>Xóa</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      <p className="text-xs uppercase tracking-wide text-zinc-400">{label}</p>
      <div className="mt-1 font-semibold">{value}</div>
    </div>
  );
}
