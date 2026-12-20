import { LogOut, Menu, Plus } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../common/Toast.jsx';

function getPageTitle(pathname) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/subscriptions') return 'All Subscriptions';
  if (pathname === '/subscriptions/new') return 'Add Subscription';
  if (pathname.endsWith('/edit')) return 'Edit Subscription';
  if (pathname.startsWith('/subscriptions/')) return 'Subscription Details';
  if (pathname === '/settings') return 'Settings';
  return 'SubTrack';
}

export function TopNav({ onOpenMenu }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const title = getPageTitle(location.pathname);
  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function handleLogout() {
    await logout();
    showToast('You have been signed out.', 'info');
    navigate('/login');
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">{title}</h1>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {location.pathname !== '/subscriptions/new' && (
          <Link to="/subscriptions/new" className="btn-primary hidden px-3.5 py-2 text-xs sm:inline-flex">
            <Plus className="h-4 w-4" />
            Add Subscription
          </Link>
        )}

        <Link
          to="/settings"
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-slate-100"
          title="Account settings"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
            {initials}
          </div>
          <div className="hidden text-left leading-tight md:block">
            <p className="max-w-[140px] truncate text-sm font-medium text-slate-800">{user?.name}</p>
            <p className="max-w-[140px] truncate text-xs text-slate-500">{user?.email}</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          title="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
