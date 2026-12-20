import { Link } from 'react-router-dom';
import {
  Eye,
  PauseCircle,
  Pencil,
  PlayCircle,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  capitalize,
  formatCurrency,
  formatDate,
  formatRelativeDays,
  getCycleShortLabel,
} from '../../utils/formatters.js';
import { StatusBadge } from '../common/StatusBadge.jsx';

export function SubscriptionTable({
  subscriptions,
  onPause,
  onResume,
  onRequestCancel,
  onRequestDelete,
  actionLoadingId,
}) {
  return (
    <div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-3.5">Subscription</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Amount</th>
              <th className="px-4 py-3.5">Next Billing</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subscriptions.map((sub) => {
              const isBusy = actionLoadingId === sub.id;
              return (
                <tr key={sub.id} className="transition hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <Link
                      to={`/subscriptions/${sub.id}`}
                      className="font-semibold text-slate-900 transition hover:text-brand-600"
                    >
                      {sub.name}
                    </Link>
                    {sub.paymentMethod && (
                      <p className="mt-0.5 text-xs text-slate-500">{sub.paymentMethod}</p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {sub.category}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-900">
                      {formatCurrency(sub.amount, sub.currency)}
                      <span className="font-normal text-slate-500">
                        {getCycleShortLabel(sub.billingCycle)}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatCurrency(sub.monthlyEquivalent, sub.currency)}/mo eq.
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-slate-800">{formatDate(sub.nextBillingDate)}</p>
                    {sub.status === 'active' && (
                      <p
                        className={`text-xs ${
                          sub.daysUntilNextBilling < 0
                            ? 'font-medium text-rose-600'
                            : sub.daysUntilNextBilling <= sub.reminderDaysBefore
                              ? 'font-medium text-amber-600'
                              : 'text-slate-400'
                        }`}
                      >
                        {formatRelativeDays(sub.daysUntilNextBilling)}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={sub.status} />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        to={`/subscriptions/${sub.id}`}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link
                        to={`/subscriptions/${sub.id}/edit`}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                        title="Edit subscription"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      {sub.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onPause(sub)}
                          disabled={isBusy}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-amber-50 hover:text-amber-600 disabled:opacity-40"
                          title="Pause tracking"
                        >
                          <PauseCircle className="h-4 w-4" />
                        </button>
                      )}
                      {sub.status === 'paused' && (
                        <button
                          type="button"
                          onClick={() => onResume(sub)}
                          disabled={isBusy}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-40"
                          title="Resume tracking"
                        >
                          <PlayCircle className="h-4 w-4" />
                        </button>
                      )}
                      {(sub.status === 'active' || sub.status === 'paused') && (
                        <button
                          type="button"
                          onClick={() => onRequestCancel(sub)}
                          disabled={isBusy}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-orange-50 hover:text-orange-600 disabled:opacity-40"
                          title="Mark as cancelled"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRequestDelete(sub)}
                        disabled={isBusy}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        title="Delete record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="divide-y divide-slate-100 md:hidden">
        {subscriptions.map((sub) => {
          const isBusy = actionLoadingId === sub.id;
          return (
            <div key={sub.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/subscriptions/${sub.id}`}
                    className="text-base font-semibold text-slate-900 hover:text-brand-600"
                  >
                    {sub.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {sub.category} · {capitalize(sub.billingCycle)}
                  </p>
                </div>
                <StatusBadge status={sub.status} />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">
                  {formatCurrency(sub.amount, sub.currency)}
                  <span className="font-normal text-slate-500">
                    {getCycleShortLabel(sub.billingCycle)}
                  </span>
                </span>
                <span className="text-xs text-slate-500">
                  Next: {formatDate(sub.nextBillingDate)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  to={`/subscriptions/${sub.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <Eye className="h-3.5 w-3.5" /> View
                </Link>
                <Link
                  to={`/subscriptions/${sub.id}/edit`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Link>
                {sub.status === 'active' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onPause(sub)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700"
                  >
                    <PauseCircle className="h-3.5 w-3.5" /> Pause
                  </button>
                )}
                {sub.status === 'paused' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onResume(sub)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700"
                  >
                    <PlayCircle className="h-3.5 w-3.5" /> Resume
                  </button>
                )}
                {(sub.status === 'active' || sub.status === 'paused') && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onRequestCancel(sub)}
                    className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-medium text-orange-700"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onRequestDelete(sub)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
