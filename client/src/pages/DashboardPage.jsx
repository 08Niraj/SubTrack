import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { fetchDashboardStats } from '../api/dashboard.api.js';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorAlert } from '../components/common/ErrorAlert.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  CATEGORY_COLORS,
  STATUS_COLORS,
  SUPPORTED_CURRENCIES,
} from '../utils/constants.js';
import {
  capitalize,
  formatCurrency,
  formatDate,
  formatRelativeDays,
  getApiErrorMessage,
  getCycleShortLabel,
} from '../utils/formatters.js';

export function DashboardPage() {
  const { user } = useAuth();
  const storageKey = user?.id ? `subtrack_display_currency_${user.id}` : null;

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Empty string means "auto" (use user's active currency or defaultCurrency on backend)
  const [selectedCurrency, setSelectedCurrency] = useState(() => {
    if (!storageKey) return '';
    try {
      return localStorage.getItem(storageKey) || '';
    } catch {
      return '';
    }
  });

  // Reset selected currency when switching accounts
  useEffect(() => {
    if (!storageKey) {
      setSelectedCurrency('');
      return;
    }
    try {
      setSelectedCurrency(localStorage.getItem(storageKey) || '');
    } catch {
      setSelectedCurrency('');
    }
  }, [storageKey]);

  const loadStats = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const data = await fetchDashboardStats({
          upcomingDays: 30,
          convert: true,
          displayCurrency: selectedCurrency,
        });
        setStats(data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load dashboard statistics.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCurrency]
  );

  useEffect(() => {
    loadStats({ silent: stats !== null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCurrency]);

  function handleCurrencyChange(event) {
    const nextCurrency = event.target.value;
    setSelectedCurrency(nextCurrency);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, nextCurrency);
      } catch {
        // ignore storage errors
      }
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoadingSpinner label="Loading your subscription dashboard..." size="lg" />
      </div>
    );
  }

  if (error) {
    return <ErrorAlert message={error} onRetry={loadStats} />;
  }

  if (!stats) return null;

  const hasAnySubscriptions = stats.statusSummary.total > 0;
  const currency = stats.currency || user?.defaultCurrency || 'INR';
  const isConverted = Boolean(stats.conversion?.isConverted);
  const rateEntries = Object.entries(stats.conversion?.ratesToTarget || {});
  const sourceLabel =
    stats.conversion?.source === 'live'
      ? `Live rate${stats.conversion.updatedAt ? ` (${stats.conversion.updatedAt})` : ''}`
      : stats.conversion?.source === 'cache'
        ? `Cached rate${stats.conversion.updatedAt ? ` (${stats.conversion.updatedAt})` : ''}`
        : 'Estimated fallback rate';

  const statusChartData = [
    { name: 'Active', key: 'active', value: stats.statusSummary.active },
    { name: 'Paused', key: 'paused', value: stats.statusSummary.paused },
    { name: 'Cancelled', key: 'cancelled', value: stats.statusSummary.cancelled },
    { name: 'Expired', key: 'expired', value: stats.statusSummary.expired },
  ].filter((entry) => entry.value > 0);

  return (
    <div className="space-y-6">
      {/* Compact currency bar with ONE conversion dropdown */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {isConverted ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Converted to {currency}
              </span>
              <span className="text-slate-400">·</span>
              <span>{sourceLabel}</span>
              {rateEntries.length > 0 && (
                <>
                  <span className="text-slate-400">·</span>
                  <span>
                    {rateEntries
                      .map(([from, rate]) => `1 ${from} ≈ ${formatCurrency(rate, currency)}`)
                      .join(', ')}
                  </span>
                </>
              )}
              {stats.unconvertedCurrencies?.length > 0 && (
                <span className="font-medium text-amber-700">
                  (Excluded: {stats.unconvertedCurrencies.join(', ')})
                </span>
              )}
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              All active totals shown in <span className="font-semibold text-slate-700">{currency}</span>
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
          {refreshing && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
          <label htmlFor="dashboard-currency" className="text-xs font-medium text-slate-500">
            Currency
          </label>
          <select
            id="dashboard-currency"
            value={selectedCurrency || currency}
            onChange={handleCurrencyChange}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          >
            {SUPPORTED_CURRENCIES.map((curr) => (
              <option key={curr.code} value={curr.code}>
                {curr.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {stats.overdueRenewalsCount > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>{stats.overdueRenewalsCount}</strong> active{' '}
              {stats.overdueRenewalsCount === 1 ? 'subscription has' : 'subscriptions have'} a
              stored billing date in the past. SubTrack never auto-advances dates when you open the
              dashboard — review and update them manually if renewed.
            </span>
          </div>
          <Link
            to="/subscriptions?status=active&sortBy=nextBillingDate&sortOrder=asc"
            className="shrink-0 text-xs font-semibold text-amber-900 underline hover:text-amber-700"
          >
            Review now
          </Link>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Active Subscriptions"
          value={stats.totalActiveSubscriptions}
          subtitle={`${stats.statusSummary.total} total tracked`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          title="Est. Monthly Spending"
          value={formatCurrency(stats.estimatedMonthlySpending, currency)}
          subtitle={isConverted ? `Total in ${currency} (converted)` : `Active subscriptions in ${currency}`}
          icon={Wallet}
          accent="brand"
        />
        <KpiCard
          title="Est. Yearly Spending"
          value={formatCurrency(stats.estimatedYearlySpending, currency)}
          subtitle={`Annualized total in ${currency}`}
          icon={TrendingUp}
          accent="violet"
        />
        <KpiCard
          title="Upcoming Renewals"
          value={stats.upcomingRenewals.length}
          subtitle={`Within next ${stats.upcomingDays} days`}
          icon={CalendarClock}
          accent="amber"
        />
      </section>

      {!hasAnySubscriptions ? (
        <EmptyState
          icon={Wallet}
          title="No subscriptions tracked yet"
          description="Add your first recurring subscription to see monthly/yearly expense estimates, upcoming renewals, and category insights."
          action={
            <Link to="/subscriptions/new" className="btn-primary">
              <Plus className="h-4 w-4" />
              Add your first subscription
            </Link>
          }
        />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="card p-5 sm:p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Category Expense Breakdown
                  </h2>
                  <p className="text-xs text-slate-500">
                    Monthly equivalent of active subscriptions ({currency})
                  </p>
                </div>
              </div>

              {stats.categoryBreakdown.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
                  No active subscription expenses to display.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats.categoryBreakdown}
                      layout="vertical"
                      margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        tickFormatter={(val) => formatCurrency(val, currency)}
                      />
                      <YAxis
                        type="category"
                        dataKey="category"
                        width={115}
                        tick={{ fontSize: 12, fill: '#334155' }}
                      />
                      <Tooltip
                        formatter={(value) => [formatCurrency(value, currency), 'Monthly eq.']}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 10px 25px -10px rgba(15, 23, 42, 0.12)',
                        }}
                      />
                      <Bar dataKey="monthlyTotal" radius={[0, 8, 8, 0]} maxBarSize={28}>
                        {stats.categoryBreakdown.map((entry) => (
                          <Cell
                            key={entry.category}
                            fill={CATEGORY_COLORS[entry.category] || '#6366f1'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">Status Summary</h2>
                <p className="text-xs text-slate-500">All tracked subscription records</p>
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {statusChartData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={STATUS_COLORS[entry.key] || '#64748b'}
                          stroke="none"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 space-y-2">
                {['active', 'paused', 'cancelled', 'expired'].map((key) => (
                  <div key={key} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[key] }}
                      />
                      <span className="text-slate-600">{capitalize(key)}</span>
                    </div>
                    <span className="font-semibold text-slate-900">
                      {stats.statusSummary[key]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Upcoming Renewals</h2>
                  <p className="text-xs text-slate-500">
                    Active subscriptions renewing in the next {stats.upcomingDays} days
                  </p>
                </div>
                <Link
                  to="/subscriptions?status=active&sortBy=nextBillingDate&sortOrder=asc"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {stats.upcomingRenewals.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-500">
                  No active renewals scheduled in the next {stats.upcomingDays} days.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {stats.upcomingRenewals.map((sub) => (
                    <li key={sub.id}>
                      <Link
                        to={`/subscriptions/${sub.id}`}
                        className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-slate-50 sm:px-6"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {sub.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatDate(sub.nextBillingDate)} ·{' '}
                            <span
                              className={
                                sub.daysUntilNextBilling <= sub.reminderDaysBefore
                                  ? 'font-medium text-amber-600'
                                  : ''
                              }
                            >
                              {formatRelativeDays(sub.daysUntilNextBilling)}
                            </span>
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold text-slate-900">
                            {formatCurrency(sub.amount, sub.currency)}
                          </p>
                          <p className="text-xs text-slate-400">
                            {getCycleShortLabel(sub.billingCycle)}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Recently Added</h2>
                  <p className="text-xs text-slate-500">Your latest tracked subscriptions</p>
                </div>
                <Link
                  to="/subscriptions"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {stats.recentlyAdded.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-500">
                  No subscriptions added yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {stats.recentlyAdded.map((sub) => (
                    <li key={sub.id}>
                      <Link
                        to={`/subscriptions/${sub.id}`}
                        className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-slate-50 sm:px-6"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {sub.name}
                            </p>
                            <StatusBadge status={sub.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{sub.category}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold text-slate-900">
                            {formatCurrency(sub.amount, sub.currency)}
                          </p>
                          <p className="text-xs text-slate-400">{capitalize(sub.billingCycle)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon: Icon, accent }) {
  const accentStyles = {
    emerald: 'bg-emerald-50 text-emerald-600',
    brand: 'bg-brand-50 text-brand-600',
    violet: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accentStyles[accent] || accentStyles.brand}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
