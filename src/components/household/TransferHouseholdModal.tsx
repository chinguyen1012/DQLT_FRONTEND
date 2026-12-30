import { Combobox } from '@/components/ui/Combobox';
import { Alert, Button, Modal } from '@/components/ui';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { Household, MilitiaCard, managerOf } from '@/lib/types';
import { useEffect, useState } from 'react';

export default function TransferHouseholdModal({
  open,
  household,
  managers,
  onClose,
  onSaved,
}: {
  open: boolean;
  household: Household | null;
  managers: MilitiaCard[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const current = managerOf(household?.managedBy || '');
  const [managedBy, setManagedBy] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setManagedBy('');
    setError('');
  }, [open, household?._id]);

  const submit = async () => {
    if (!household) return;
    if (!managedBy) {
      setError('Chọn dân quân nhận hộ');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await api.put(`/households/${household._id}/transfer`, { managedBy });
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Không chuyển được hộ'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title="Chuyển hộ dân" onClose={onClose}>
      <div className="space-y-3">
        {error ? <Alert>{error}</Alert> : null}
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Chuyển hộ <span className="font-semibold">{household?.hoTen}</span>
          {current ? ` từ ${current.name}` : ''} sang dân quân khác. Sau khi chuyển, dân quân cũ sẽ không còn thấy hộ này.
        </p>
        <div>
          <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">Dân quân nhận hộ</p>
          <Combobox
            value={managedBy}
            onChange={setManagedBy}
            placeholder="Chọn dân quân"
            searchable
            searchPlaceholder="Tìm dân quân"
            options={managers
              .filter((item) => item.active && item._id !== current?._id)
              .map((item) => ({
                value: item._id,
                label: item.name,
                hint: item.khuVuc || `@${item.username}`,
              }))}
          />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? 'Đang chuyển...' : 'Chuyển hộ'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
