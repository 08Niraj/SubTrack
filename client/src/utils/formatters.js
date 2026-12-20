export function formatCurrency(amount, currency = 'INR') {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '—';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric.toFixed(2)}`;
  }
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  // Parse YYYY-MM-DD in UTC so local browser timezone never shifts the date.
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateString));
  const date = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    : new Date(dateString);

  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatRelativeDays(days) {
  if (typeof days !== 'number' || Number.isNaN(days)) return '—';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `In ${days} days`;
}

export function getCycleShortLabel(cycle) {
  const map = {
    weekly: '/wk',
    monthly: '/mo',
    quarterly: '/qtr',
    yearly: '/yr',
  };
  return map[cycle] || '';
}

export function capitalize(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const responseData = error?.response?.data;
  if (responseData?.details && Array.isArray(responseData.details) && responseData.details.length > 0) {
    return responseData.details.map((d) => d.message).join(' ');
  }
  if (responseData?.message) {
    return responseData.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}
