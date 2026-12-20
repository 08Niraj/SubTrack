import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CreditCard, Plus, RotateCcw, Search } from 'lucide-react';
import {
  cancelSubscription,
  deleteSubscription,
  fetchSubscriptions,
  pauseSubscription,
  resumeSubscription,
} from '../api/subscriptions.api.js';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorAlert } from '../components/common/ErrorAlert.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { Pagination } from '../components/common/Pagination.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { CancelSubscriptionDialog } from '../components/subscriptions/CancelSubscriptionDialog.jsx';
import { SubscriptionTable } from '../components/subscriptions/SubscriptionTable.jsx';
import { SUBSCRIPTION_CATEGORIES, SUBSCRIPTION_STATUSES } from '../utils/constants.js';
import { getApiErrorMessage } from '../utils/formatters.js';

export function SubscriptionsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'nextBillingDate');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'asc');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [subscriptions, setSubscriptions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const activeSearch = searchParams.get('search') || '';

  // Keep URL query params synced with filters
  const updateQueryParams = useCallback(
    (overrides = {}) => {
      const next = {
        search: activeSearch,
        category,
        status,
        sortBy,
        sortOrder,
        page,
        ...overrides,
      };
      const params = new URLSearchParams();
      if (next.search) params.set('search', next.search);
      if (next.category) params.set('category', next.category);
      if (next.status) params.set('status', next.status);
      if (next.sortBy && next.sortBy !== 'nextBillingDate') params.set('sortBy', next.sortBy);
      if (next.sortOrder && next.sortOrder !== 'asc') params.set('sortOrder', next.sortOrder);
      if (next.page && next.page > 1) params.set('page', String(next.page));
      setSearchParams(params, { replace: true });
    },
    [activeSearch, category, status, sortBy, sortOrder, page, setSearchParams]
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== activeSearch) {
        setPage(1);
        updateQueryParams({ search: searchInput.trim(), page: 1 });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, activeSearch, updateQueryParams]);

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchSubscriptions({
        search: activeSearch,
        category,
        status,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setSubscriptions(data.subscriptions);
      setPagination(data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load subscriptions.'));
    } finally {
      setLoading(false);
    }
  }, [activeSearch, category, status, sortBy, sortOrder, page]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const hasActiveFilters = Boolean(activeSearch || category || status);

  function handleResetFilters() {
    setSearchInput('');
    setCategory('');
    setStatus('');
    setSortBy('nextBillingDate');
    setSortOrder('asc');
    setPage(1);
    setSearchParams({}, { replace: true });
  }

  async function handlePause(sub) {
    setActionLoadingId(sub.id);
    try {
      const res = await pauseSubscription(sub.id);
      showToast(res.message || `Paused tracking for ${sub.name}.`);
      await loadSubscriptions();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not pause subscription.'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleResume(sub) {
    setActionLoadingId(sub.id);
    try {
      const res = await resumeSubscription(sub.id);
      showToast(res.message || `Resumed tracking for ${sub.name}.`);
      await loadSubscriptions();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not resume subscription.'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleConfirmCancel(payload) {
    if (!cancelTarget) return;
    setActionLoadingId(cancelTarget.id);
    try {
      const res = await cancelSubscription(cancelTarget.id, payload);
      showToast(res.message || 'Marked as cancelled in SubTrack.', 'info', 6000);
      setCancelTarget(null);
      await loadSubscriptions();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not cancel subscription.'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionLoadingId(deleteTarget.id);
    try {
      const res = await deleteSubscription(deleteTarget.id);
      showToast(res.message || 'Subscription record deleted.', 'info', 6000);
      setDeleteTarget(null);
      await loadSubscriptions();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete subscription.'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            Search, filter, sort, and manage all your recurring subscriptions.
          </p>
        </div>
        <Link to="/subscriptions/new" className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add Subscription
        </Link>
      </div>

      {/* Filters toolbar */}
      <div className="card p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name..."
              className="input-field pl-10"
              aria-label="Search subscriptions by name"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
                updateQueryParams({ category: e.target.value, page: 1 });
              }}
              className="input-field"
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {SUBSCRIPTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
                updateQueryParams({ status: e.target.value, page: 1 });
              }}
              className="input-field"
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {SUBSCRIPTION_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 lg:col-span-3">
            <select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split(':');
                setSortBy(field);
                setSortOrder(order);
                setPage(1);
                updateQueryParams({ sortBy: field, sortOrder: order, page: 1 });
              }}
              className="input-field"
              aria-label="Sort subscriptions"
            >
              <option value="nextBillingDate:asc">Next billing (soonest)</option>
              <option value="nextBillingDate:desc">Next billing (latest)</option>
              <option value="amount:desc">Amount (highest)</option>
              <option value="amount:asc">Amount (lowest)</option>
              <option value="createdAt:desc">Recently added</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="btn-secondary shrink-0 px-3"
                title="Reset filters"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <ErrorAlert message={error} onRetry={loadSubscriptions} />

      {loading ? (
        <div className="card flex min-h-[280px] items-center justify-center">
          <LoadingSpinner label="Loading subscriptions..." />
        </div>
      ) : subscriptions.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={hasActiveFilters ? 'No matching subscriptions' : 'No subscriptions yet'}
          description={
            hasActiveFilters
              ? 'Try clearing or adjusting your search and filters to see more results.'
              : 'Add your first subscription to start tracking renewals and recurring costs.'
          }
          action={
            hasActiveFilters ? (
              <button type="button" onClick={handleResetFilters} className="btn-secondary">
                Clear filters
              </button>
            ) : (
              <Link to="/subscriptions/new" className="btn-primary">
                <Plus className="h-4 w-4" />
                Add Subscription
              </Link>
            )
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <SubscriptionTable
            subscriptions={subscriptions}
            onPause={handlePause}
            onResume={handleResume}
            onRequestCancel={(sub) => setCancelTarget(sub)}
            onRequestDelete={(sub) => setDeleteTarget(sub)}
            actionLoadingId={actionLoadingId}
          />
          <Pagination
            pagination={pagination}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              updateQueryParams({ page: nextPage });
            }}
          />
        </div>
      )}

      {/* Cancel confirmation dialog */}
      <CancelSubscriptionDialog
        open={Boolean(cancelTarget)}
        subscription={cancelTarget}
        loading={cancelTarget ? actionLoadingId === cancelTarget.id : false}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title={`Delete "${deleteTarget?.name || 'subscription'}" record?`}
        description="This permanently removes the tracking record from SubTrack. This action cannot be undone."
        warning="Important: Deleting a record from SubTrack does NOT cancel your actual subscription with the provider. If you want to keep history, mark it as cancelled instead."
        confirmLabel="Delete Record"
        loading={deleteTarget ? actionLoadingId === deleteTarget.id : false}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
