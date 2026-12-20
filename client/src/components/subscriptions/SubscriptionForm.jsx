import { useEffect, useState } from 'react';
import { CalendarDays, Info } from 'lucide-react';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUPPORTED_CURRENCIES,
} from '../../utils/constants.js';
import { getTodayISO } from '../../utils/formatters.js';

export function SubscriptionForm({
  initialValues = null,
  defaultCurrency = 'INR',
  isEdit = false,
  submitting = false,
  error = '',
  submitLabel = isEdit ? 'Save Changes' : 'Add Subscription',
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    name: '',
    amount: '',
    currency: defaultCurrency || 'INR',
    category: 'Entertainment',
    billingCycle: 'monthly',
    startDate: getTodayISO(),
    nextBillingDate: '',
    reminderDaysBefore: 3,
    paymentMethod: '',
    recalculateNextBillingDate: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setForm({
        name: initialValues.name || '',
        amount: initialValues.amount ?? '',
        currency: initialValues.currency || defaultCurrency || 'INR',
        category: initialValues.category || 'Entertainment',
        billingCycle: initialValues.billingCycle || 'monthly',
        startDate: initialValues.startDate || getTodayISO(),
        nextBillingDate: initialValues.nextBillingDate || '',
        reminderDaysBefore: initialValues.reminderDaysBefore ?? 3,
        paymentMethod: initialValues.paymentMethod || '',
        recalculateNextBillingDate: false,
      });
    }
  }, [initialValues, defaultCurrency]);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function validate() {
    const errors = {};
    if (!form.name.trim()) {
      errors.name = 'Subscription name is required.';
    }
    const parsedAmount = Number(form.amount);
    if (!form.amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      errors.amount = 'Enter a valid amount greater than 0.';
    }
    if (!form.startDate) {
      errors.startDate = 'Start date is required.';
    }
    const reminder = Number(form.reminderDaysBefore);
    if (Number.isNaN(reminder) || !Number.isInteger(reminder) || reminder < 0 || reminder > 90) {
      errors.reminderDaysBefore = 'Reminder days must be a whole number between 0 and 90.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      amount: Number(form.amount),
      currency: form.currency.toUpperCase(),
      category: form.category,
      billingCycle: form.billingCycle,
      startDate: form.startDate,
      reminderDaysBefore: Number(form.reminderDaysBefore),
      paymentMethod: form.paymentMethod.trim(),
    };

    if (isEdit) {
      if (form.recalculateNextBillingDate) {
        payload.recalculateNextBillingDate = true;
      } else if (form.nextBillingDate) {
        payload.nextBillingDate = form.nextBillingDate;
      } else {
        // Explicitly send null so clearing the date triggers backend recalculation.
        payload.nextBillingDate = null;
      }
    } else if (form.nextBillingDate) {
      payload.nextBillingDate = form.nextBillingDate;
    }

    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="sub-name" className="label-text">
            Subscription name <span className="text-rose-500">*</span>
          </label>
          <input
            id="sub-name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g., Netflix, Spotify, AWS, Notion"
            className="input-field"
            maxLength={120}
            required
          />
          {fieldErrors.name && <p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p>}
        </div>

        <div>
          <label htmlFor="sub-amount" className="label-text">
            Amount <span className="text-rose-500">*</span>
          </label>
          <input
            id="sub-amount"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            value={form.amount}
            onChange={handleChange}
            placeholder="499.00"
            className="input-field"
            required
          />
          {fieldErrors.amount && <p className="mt-1 text-xs text-rose-600">{fieldErrors.amount}</p>}
        </div>

        <div>
          <label htmlFor="sub-currency" className="label-text">
            Currency
          </label>
          <select
            id="sub-currency"
            name="currency"
            value={form.currency}
            onChange={handleChange}
            className="input-field"
          >
            {SUPPORTED_CURRENCIES.map((curr) => (
              <option key={curr.code} value={curr.code}>
                {curr.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sub-category" className="label-text">
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            id="sub-category"
            name="category"
            value={form.category}
            onChange={handleChange}
            className="input-field"
          >
            {SUBSCRIPTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sub-billing-cycle" className="label-text">
            Billing cycle <span className="text-rose-500">*</span>
          </label>
          <select
            id="sub-billing-cycle"
            name="billingCycle"
            value={form.billingCycle}
            onChange={handleChange}
            className="input-field"
          >
            {BILLING_CYCLES.map((cycle) => (
              <option key={cycle.value} value={cycle.value}>
                {cycle.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sub-start-date" className="label-text">
            Start date <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              id="sub-start-date"
              name="startDate"
              type="date"
              value={form.startDate}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          {fieldErrors.startDate && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.startDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="sub-next-billing" className="label-text">
            Next billing date{' '}
            {!isEdit && <span className="font-normal text-slate-400">(optional)</span>}
          </label>
          <input
            id="sub-next-billing"
            name="nextBillingDate"
            type="date"
            value={form.nextBillingDate}
            onChange={handleChange}
            disabled={isEdit && form.recalculateNextBillingDate}
            className="input-field"
          />
          <p className="mt-1 flex items-start gap-1 text-xs text-slate-500">
            <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Leave blank to calculate automatically from start date &amp; billing cycle.
          </p>
        </div>

        {isEdit && (
          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                name="recalculateNextBillingDate"
                checked={form.recalculateNextBillingDate}
                onChange={handleChange}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                Recalculate next billing date automatically from the start date and billing cycle
              </span>
            </label>
          </div>
        )}

        <div>
          <label htmlFor="sub-reminder-days" className="label-text">
            Reminder days before billing
          </label>
          <input
            id="sub-reminder-days"
            name="reminderDaysBefore"
            type="number"
            min="0"
            max="90"
            step="1"
            value={form.reminderDaysBefore}
            onChange={handleChange}
            className="input-field"
          />
          {fieldErrors.reminderDaysBefore && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.reminderDaysBefore}</p>
          )}
        </div>

        <div>
          <label htmlFor="sub-payment-method" className="label-text">
            Payment method <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="sub-payment-method"
            name="paymentMethod"
            type="text"
            value={form.paymentMethod}
            onChange={handleChange}
            placeholder="e.g., HDFC Credit Card, UPI, PayPal"
            className="input-field"
            maxLength={80}
          />
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-xs leading-relaxed text-brand-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p>
          SubTrack tracks recurring expenses only. Payment methods are stored as plain text labels
          for your reference — no card numbers or banking credentials should be entered.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
        )}
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
