export function errorMessage(error: unknown, fallback = 'Có lỗi xảy ra') {
  const err = error as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = err?.response?.data?.message;
  if (Array.isArray(message)) return message.join('. ');
  if (typeof message === 'string' && message.trim()) return message;
  return fallback;
}

export function formatDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN');
}
