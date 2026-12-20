export const BILLING_CYCLES = [
  { value: 'weekly', label: 'Weekly', shortLabel: '/wk' },
  { value: 'monthly', label: 'Monthly', shortLabel: '/mo' },
  { value: 'quarterly', label: 'Quarterly', shortLabel: '/qtr' },
  { value: 'yearly', label: 'Yearly', shortLabel: '/yr' },
];

export const SUBSCRIPTION_CATEGORIES = [
  'Entertainment',
  'Productivity',
  'Cloud & Hosting',
  'Utilities',
  'Software',
  'Health & Fitness',
  'Education',
  'News & Media',
  'Finance',
  'Shopping',
  'Other',
];

export const SUBSCRIPTION_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

export const SUPPORTED_CURRENCIES = [
  { code: 'INR', label: 'INR — Indian Rupee (₹)' },
  { code: 'USD', label: 'USD — US Dollar ($)' },
  { code: 'EUR', label: 'EUR — Euro (€)' },
  { code: 'GBP', label: 'GBP — British Pound (£)' },
  { code: 'AUD', label: 'AUD — Australian Dollar (A$)' },
  { code: 'CAD', label: 'CAD — Canadian Dollar (C$)' },
  { code: 'SGD', label: 'SGD — Singapore Dollar (S$)' },
  { code: 'JPY', label: 'JPY — Japanese Yen (¥)' },
];

export const CATEGORY_COLORS = {
  Entertainment: '#6366f1',
  Productivity: '#0ea5e9',
  'Cloud & Hosting': '#8b5cf6',
  Utilities: '#14b8a6',
  Software: '#f59e0b',
  'Health & Fitness': '#10b981',
  Education: '#3b82f6',
  'News & Media': '#ec4899',
  Finance: '#06b6d4',
  Shopping: '#f97316',
  Other: '#64748b',
};

export const STATUS_COLORS = {
  active: '#10b981',
  paused: '#f59e0b',
  cancelled: '#f43f5e',
  expired: '#64748b',
};
