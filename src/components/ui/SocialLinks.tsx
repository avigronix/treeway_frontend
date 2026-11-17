import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

// YouTube / Facebook / Instagram page logos (Vinay 17 Nov). The admin sets the links in Company details; a link that
// is not set shows no logo. The server accepts only that site's own https link, so a tap never goes anywhere else.

export interface SocialLinkSet {
  youtube?: string;
  facebook?: string;
  instagram?: string;
}

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

const SITES: { key: keyof SocialLinkSet; label: string; bg: string; logo: ReactNode }[] = [
  {
    key: 'youtube',
    label: 'Treeway on YouTube',
    bg: 'bg-[#FF0000]',
    logo: svg(
      <>
        <rect x="2" y="5" width="20" height="14" rx="4" fill="#fff" />
        <path d="M10 9v6l5.2-3z" fill="#FF0000" />
      </>,
    ),
  },
  {
    key: 'facebook',
    label: 'Treeway on Facebook',
    bg: 'bg-[#1877F2]',
    logo: svg(
      <path
        fill="#fff"
        d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21z"
      />,
    ),
  },
  {
    key: 'instagram',
    label: 'Treeway on Instagram',
    bg: 'bg-linear-45 from-[#F9A825] via-[#E1306C] to-[#833AB4]',
    logo: svg(
      <>
        <rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="#fff" strokeWidth="2" />
        <circle cx="12" cy="12" r="3.6" fill="none" stroke="#fff" strokeWidth="2" />
        <circle cx="17" cy="7" r="1.2" fill="#fff" />
      </>,
    ),
  },
];

/** Round logos; nothing at all when no link is set. */
export function SocialLinks({ links, className }: { links?: SocialLinkSet | null; className?: string }) {
  const shown = SITES.filter((s) => links?.[s.key]);
  if (!shown.length) return null;
  return (
    <ul aria-label="Follow Treeway" className={cx('m-0 flex list-none items-center gap-2.5 p-0', className)}>
      {shown.map((s) => (
        <li key={s.key}>
          <a
            href={links?.[s.key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            title={s.label}
            className={cx(
              'grid size-11 place-items-center rounded-full shadow-[0_4px_10px_-4px_rgba(0,0,0,.35)] transition-transform motion-safe:hover:-translate-y-0.5',
              s.bg,
            )}
          >
            {s.logo}
          </a>
        </li>
      ))}
    </ul>
  );
}
