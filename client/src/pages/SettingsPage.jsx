import { Calendar, Coins, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/formatters.js';

export function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="card p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Account Profile</h2>
            <p className="text-xs text-slate-500">Your SubTrack account details.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <User className="h-3.5 w-3.5" />
              <span>Full name</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">{user?.name || '—'}</p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              <span>Email address</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">{user?.email || '—'}</p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Coins className="h-3.5 w-3.5" />
              <span>Default currency</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {user?.defaultCurrency || 'INR'}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              <span>Member since</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {formatDate(user?.createdAt)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
