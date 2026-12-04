import { Link } from 'react-router';
import { Icon } from '@/components/layout/icons';
import { useCbUnread } from './useUnread';

/** The bell: new Cash Book entries in books shared with me (Vinay 4 Dec). Opens Cash Book → Updates. */
export function CashbookBell({ to }: { to: string }) {
  const n = useCbUnread().data ?? 0;
  const label = n ? `Notifications: ${n >= 100 ? '99+' : n} new` : 'Notifications';
  return (
    <Link
      to={to}
      aria-label={label}
      title={label}
      className="relative inline-flex size-11 flex-none items-center justify-center rounded-xl border border-line bg-white text-ink no-underline hover:bg-tint"
    >
      {Icon.bell}
      {n > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-red px-1 text-[11px] leading-none font-bold text-white"
        >
          {n >= 100 ? '99+' : n}
        </span>
      )}
    </Link>
  );
}
