import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Calendar,
  CreditCard,
  Info,
  PauseCircle,
  Pencil,
  PlayCircle,
  Tag,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  cancelSubscription,
  deleteSubscription,
  fetchSubscriptionById,
  pauseSubscription,
  resumeSubscription,
} from '../api/subscriptions.api.js';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { ErrorAlert } from '../components/common/ErrorAlert.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { CancelSubscriptionDialog } from '../components/subscriptions/CancelSubscriptionDialog.jsx';
import {
  capitalize,
  formatCurrency,
  formatDate,
  formatRelativeDays,
  getApiErrorMessage,
  getCycleShortLabel,
} from '../utils/formatters.js';

export function SubscriptionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const loadSubscription = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchSubscriptionById(id);
      setSubscription(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load subscription details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  async function handlePause() {
    setBusy(true);
    try {
      const res = await pauseSubscription(id);
      setSubscription(res.data.subscription);
      showToast(res.message || 'Subscription tracking paused.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not pause subscription.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleResume() {
    setBusy(true);
    try {
      const res = await resumeSubscription(id);
      setSubscription(res.data.subscription);
      showToast(res.message || 'Subscription tracking resumed.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not resume subscription.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmCancel(payload) {
    setBusy(true);
    try {
      const res = await cancelSubscription(id, payload);
      setSubscription(res.data.subscription);
      setShowCancelDialog(false);
      showToast(res.message || 'Marked as cancelled in SubTrack.', 'info', 6000);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not cancel subscription.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    setBusy(true);
    try {
      const res = await deleteSubscription(id);
      showToast(res.message || 'Subscription record deleted.', 'info', 6000);
      navigate('/subscriptions', { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete subscription.'), 'error');
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[340px] items-center justify-center">
        <LoadingSpinner label="Loading subscription details..." />
      </div>
    );
  }

  if (error || !subscription) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          to="/subscriptions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Subscriptions
        </Link>
        <ErrorAlert message={error || 'Subscription not found.'} onRetry={loadSubscription} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/subscriptions"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Subscriptions
      </Link>

      {/* Hero summary card */}
      <div className="card p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {subscription.name}
              </h2>
              <StatusBadge status={subscription.status} />
            </div>
            <p className="mt-1.5 text-sm text-slate-500">
              {subscription.category} · Billed {subscription.billingCycle}
            </p>
          </div>

          <div className="sm:text-right">
            <p className="text-3xl font-bold tracking-tight text-slate-900">
              {formatCurrency(subscription.amount, subscription.currency)}
              <span className="text-base font-medium text-slate-500">
                {getCycleShortLabel(subscription.billingCycle)}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatCurrency(subscription.monthlyEquivalent, subscription.currency)}/mo ·{' '}
              {formatCurrency(subscription.yearlyEquivalent, subscription.currency)}/yr equivalent
            </p>
          </div>
        </div>

        {/* Status notice */}
        {subscription.status === 'cancelled' && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
            <p className="font-semibold">Recorded as cancelled in SubTrack</p>
            <p className="mt-1 text-xs text-rose-800">
              {subscription.cancelledAt
                ? `Confirmation recorded on ${formatDate(subscription.cancelledAt)}. `
                : ''}
              SubTrack only logs your confirmation — it does not automatically cancel plans at
              external service providers.
            </p>
            {subscription.cancellationNote && (
              <p className="mt-1.5 text-xs italic text-rose-900">
                Note: &ldquo;{subscription.cancellationNote}&rdquo;
              </p>
            )}
          </div>
        )}

        {subscription.status === 'paused' && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Tracking is currently paused. This subscription is excluded from your active recurring
            expense totals until you resume tracking.
          </div>
        )}

        {/* Details Grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-6 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem icon={Calendar} label="Start Date" value={formatDate(subscription.startDate)} />
          <DetailItem
            icon={Calendar}
            label="Next Billing Date"
            value={formatDate(subscription.nextBillingDate)}
            sub={
              subscription.status === 'active'
                ? formatRelativeDays(subscription.daysUntilNextBilling)
                : 'Not counted while inactive'
            }
          />
          <DetailItem
            icon={Bell}
            label="Reminder Lead Time"
            value={`${subscription.reminderDaysBefore} days before`}
          />
          <DetailItem icon={Tag} label="Billing Cycle" value={capitalize(subscription.billingCycle)} />
          <DetailItem
            icon={CreditCard}
            label="Payment Method"
            value={subscription.paymentMethod || 'Not specified'}
          />
          <DetailItem icon={Info} label="Currency" value={subscription.currency} />
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-6">
          <Link to={`/subscriptions/${subscription.id}/edit`} className="btn-secondary">
            <Pencil className="h-4 w-4" />
            Edit Details
          </Link>

          {subscription.status === 'active' && (
            <button
              type="button"
              onClick={handlePause}
              disabled={busy}
              className="btn-secondary border-amber-200 text-amber-700 hover:bg-amber-50"
            >
              <PauseCircle className="h-4 w-4" />
              Pause Tracking
            </button>
          )}

          {subscription.status === 'paused' && (
            <button
              type="button"
              onClick={handleResume}
              disabled={busy}
              className="btn-secondary border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            >
              <PlayCircle className="h-4 w-4" />
              Resume Tracking
            </button>
          )}

          {(subscription.status === 'active' || subscription.status === 'paused') && (
            <button
              type="button"
              onClick={() => setShowCancelDialog(true)}
              disabled={busy}
              className="btn-secondary border-orange-200 text-orange-700 hover:bg-orange-50"
            >
              <XCircle className="h-4 w-4" />
              Mark as Cancelled
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowDeleteDialog(true)}
            disabled={busy}
            className="btn-danger sm:ml-auto"
          >
            <Trash2 className="h-4 w-4" />
            Delete Record
          </button>
        </div>
      </div>

      {/* Metadata footer */}
      <p className="text-xs text-slate-400">
        Created {formatDate(subscription.createdAt)} · Last updated {formatDate(subscription.updatedAt)}
      </p>

      <CancelSubscriptionDialog
        open={showCancelDialog}
        subscription={subscription}
        loading={busy}
        onConfirm={handleConfirmCancel}
        onClose={() => setShowCancelDialog(false)}
      />

      <ConfirmDialog
        open={showDeleteDialog}
        variant="danger"
        title={`Delete "${subscription.name}" record?`}
        description="This permanently removes this tracking record from SubTrack. This action cannot be undone."
        warning="Important: Deleting a record from SubTrack does NOT cancel your actual subscription with the provider."
        confirmLabel="Delete Record"
        loading={busy}
        onConfirm={handleConfirmDelete}
        onClose={() => setShowDeleteDialog(false)}
      />
    </div>
  );
}

function DetailItem({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Icon className="h-3.5 w-3.5" />
        <span>{label}</span>
      </div>
      <p className="mt-1.5 text-sm font-semibold text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}
