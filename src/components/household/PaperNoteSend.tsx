import FoldSend from '@/components/household/FoldSend';
import { AnimatePresence, motion } from 'framer-motion';
import { KeyboardEvent, useEffect, useRef, useState } from 'react';

export default function PaperNoteSend({
  value,
  onChange,
  sent,
  onSent,
  onCommit,
  savedHint,
}: {
  value: string;
  onChange: (value: string) => void;
  sent: boolean;
  onSent: (sent: boolean) => void;
  onCommit?: (note: string) => Promise<void> | void;
  savedHint?: string;
}) {
  const sendRef = useRef<HTMLButtonElement | null>(null);
  const revealTimer = useRef<number | undefined>(undefined);
  const [phase, setPhase] = useState<'idle' | 'sent'>(sent ? 'sent' : 'idle');
  const [holdingSend, setHoldingSend] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (holdingSend) return;
    setPhase(sent ? 'sent' : 'idle');
  }, [sent, holdingSend]);

  useEffect(
    () => () => {
      window.clearTimeout(revealTimer.current);
    },
    [],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      sendRef.current?.click();
    }
  };

  return (
    <div className="relative min-h-[168px] overflow-visible">
      <AnimatePresence mode="wait">
        {phase === 'idle' ? (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="overflow-visible rounded-[22px] border border-zinc-200 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-white/5"
          >
            <textarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Viết ghi chú cho hộ này…"
              rows={4}
              className="w-full resize-none bg-transparent text-base leading-6 text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between gap-3 overflow-visible">
              <p className="text-xs text-zinc-400">Ctrl Enter để gửi</p>
              <FoldSend
                ref={sendRef}
                label="Gửi"
                pendingLabel="Đang gửi"
                successLabel="Đã gửi"
                retryLabel="Thử lại"
                background="#146c3a"
                color="#fafafa"
                successColor="#8cd8b6"
                errorColor="#f29b91"
                width={148}
                height={44}
                radius={14}
                disabled={!value.trim()}
                onSend={async () => {
                  const note = value.trim();
                  if (!note) throw new Error('empty');
                  setHoldingSend(true);
                  setSaving(true);
                  setError('');
                  try {
                    await onCommit?.(note);
                  } finally {
                    setSaving(false);
                  }
                }}
                onSuccess={() => {
                  onSent(true);
                  window.clearTimeout(revealTimer.current);
                  revealTimer.current = window.setTimeout(() => {
                    setHoldingSend(false);
                    setPhase('sent');
                  }, 900);
                }}
                onError={() => {
                  setHoldingSend(false);
                  setError('Không lưu được ghi chú');
                  onSent(false);
                }}
              />
            </div>
            {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
          </motion.div>
        ) : null}

        {phase === 'sent' ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[22px] border border-zinc-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold">
                {saving ? 'Đang lưu ghi chú...' : onCommit ? 'Đã lưu ghi chú' : 'Đã gắn ghi chú'}
              </p>
              <p className="text-xs text-zinc-400">
                {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">{value}</p>
            <p className="mt-2 text-xs text-zinc-400">
              {savedHint || 'Ghi chú đã được lưu vào hồ sơ hộ.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="rounded-xl bg-[#146c3a] px-3 py-2 text-sm font-semibold text-white"
                onClick={() => {
                  onChange('');
                  onSent(false);
                  setPhase('idle');
                }}
              >
                Viết ghi chú khác
              </button>
              <button
                type="button"
                className="rounded-xl bg-zinc-100 px-3 py-2 text-sm font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-100"
                onClick={() => {
                  onSent(false);
                  setPhase('idle');
                }}
              >
                Sửa và gửi lại
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
