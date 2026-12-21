import { Alert, Button, Field, PageHeader, inputClass } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { SessionUser, roleLabel } from '@/lib/types';
import { FormEvent, useEffect, useState } from 'react';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user]);

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const res = await api.put<SessionUser>('/users/me', { name, phone });
      setUser(res.data);
      setMessage('Đã cập nhật hồ sơ');
    } catch (err) {
      setError(errorMessage(err, 'Không lưu được hồ sơ'));
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      setMessage('');
      await api.put('/users/me/password', { oldPassword, newPassword });
      setOldPassword('');
      setNewPassword('');
      setMessage('Đã đổi mật khẩu');
    } catch (err) {
      setError(errorMessage(err, 'Không đổi được mật khẩu'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Hồ sơ"
        description={`${roleLabel(user?.role)} · @${user?.username || ''}`}
      />
      {message ? <div className="mb-4"><Alert tone="ok">{message}</Alert></div> : null}
      {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}

      <form onSubmit={saveProfile} className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="font-bold">Thông tin cá nhân</h2>
        <Field label="Họ tên">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Số điện thoại">
          <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>Lưu hồ sơ</Button>
        </div>
      </form>

      <form onSubmit={savePassword} className="mt-4 space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="font-bold">Đổi mật khẩu</h2>
        <Field label="Mật khẩu hiện tại">
          <input type="password" className={inputClass} value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
        </Field>
        <Field label="Mật khẩu mới">
          <input type="password" className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>Đổi mật khẩu</Button>
        </div>
      </form>
    </div>
  );
}
