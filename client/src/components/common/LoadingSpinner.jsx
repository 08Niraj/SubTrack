import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', size = 'md', className = '' }) {
  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-2.5 text-slate-500 ${className}`}>
      <Loader2 className={`${iconSizes[size] || iconSizes.md} animate-spin text-brand-600`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}
