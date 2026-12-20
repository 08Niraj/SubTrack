const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  paused: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  expired: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

const DOT_STYLES = {
  active: 'bg-emerald-500',
  paused: 'bg-amber-500',
  cancelled: 'bg-rose-500',
  expired: 'bg-slate-400',
};

const LABELS = {
  active: 'Active',
  paused: 'Paused',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

export function StatusBadge({ status }) {
  const badgeClass = STATUS_STYLES[status] || STATUS_STYLES.expired;
  const dotClass = DOT_STYLES[status] || DOT_STYLES.expired;
  const label = LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {label}
    </span>
  );
}
