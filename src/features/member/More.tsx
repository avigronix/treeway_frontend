import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { endSession, useMe } from '@/auth/session';
import { Icon } from '@/components/layout/icons';
import { Button, ButtonLink, Card, Chip, Note, SectionTitle, Skeleton, SocialLinks } from '@/components/ui';
import { isInstalled, promptInstall, useCanInstall } from '@/lib/install';
import { formatCount } from '@/lib/money';
import { useCompany } from '@/features/auth/usePublic';
import { useComplaintsMatrix, useDashboard, useVideosToday, useWalletSummary } from './data';
import { MemberPage } from './MemberPage';
import { rankLabel } from './rankText';

// "More" menu: earnings, benefits and help, install, coming soon, WhatsApp group, log out.
// Every option has the same icon as in the laptop sidebar (one line style); "Coming soon" rows have none, they
// are not options (Vinay 26 Oct).

function Item({ to, label, icon, right }: { to: string; label: string; icon: ReactNode; right?: ReactNode }) {
  return (
    <li className="border-b border-line2 last:border-b-0">
      <Link
        to={to}
        className="flex min-h-[58px] items-center justify-between gap-2.5 px-3.5 py-3 text-ink no-underline"
      >
        <span
          aria-hidden="true"
          className="flex size-9 flex-none items-center justify-center rounded-[10px] bg-tint text-g"
        >
          {icon}
        </span>
        <b className="min-w-0 flex-1 text-[13px]">{label}</b>
        {right ?? (
          <span aria-hidden="true" className="text-mut">
            ›
          </span>
        )}
      </Link>
    </li>
  );
}

function InstallCard() {
  const canInstall = useCanInstall();
  const [steps, setSteps] = useState(false);
  if (isInstalled()) return null;
  return (
    <Card className="gap-2">
      <button
        type="button"
        onClick={async () => {
          if (canInstall) await promptInstall();
          else setSteps((s) => !s);
        }}
        className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left text-ink"
      >
        <img src="/icons/icon-192.png" alt="" width={36} height={36} className="size-9 rounded-lg" />
        <span className="flex min-w-0 flex-1 flex-col">
          <b className="text-[13px]">Install Treeway on your phone</b>
          <span className="text-xs text-mut">Opens like an app, right from your home screen</span>
        </span>
        <span aria-hidden="true" className="text-mut">
          ›
        </span>
      </button>
      {steps && (
        <Note>
          In your browser menu (⋮ or the share button), tap <b>Add to Home screen</b> or <b>Install app</b>.
        </Note>
      )}
    </Card>
  );
}

export default function More() {
  const me = useMe().data;
  const wallet = useWalletSummary().data;
  const videos = useVideosToday().data;
  const complaints = useComplaintsMatrix().data;
  const company = useCompany().data;
  const dash = useDashboard().data;
  const qc = useQueryClient();
  const navigate = useNavigate();

  const open = complaints ? (complaints.Submitted ?? 0) + (complaints['In Process'] ?? 0) : 0;

  return (
    <MemberPage
      title={me ? me.full_name : <Skeleton className="h-5 w-32" />}
      subtitle={me ? `${me.user_code}${dash ? ` · ${rankLabel(dash.rank_name)}` : ''}` : undefined}
      right={
        <ButtonLink to="/profile" variant="ghost" size="sm">
          Profile
        </ButtonLink>
      }
      desktopTitle="More"
    >
      {me?.status === 'inactive' ? (
        <Card className="p-0">
          <ul className="m-0 list-none p-0">
            <Item
              to="/activate"
              label="My ID Activation"
              icon={Icon.activate}
              right={<Chip tone="wait">Not active</Chip>}
            />
          </ul>
        </Card>
      ) : null}
      <SectionTitle>Earnings</SectionTitle>
      <Card flat>
        <ul className="m-0 list-none p-0">
          <Item to="/team" label="My team" icon={Icon.team} />
          <Item to="/income?tab=levels" label="Level income" icon={Icon.levels} />
          <Item to="/rank" label="Rank and Royalty" icon={Icon.rank} />
          <Item
            to="/pins"
            label="My PINs"
            icon={Icon.pins}
            right={
              wallet && wallet.ready_pins > 0 ? (
                <Chip tone="gold">{formatCount(wallet.ready_pins)} ready</Chip>
              ) : undefined
            }
          />
        </ul>
      </Card>
      <SectionTitle>Benefits and help</SectionTitle>
      <Card flat>
        <ul className="m-0 list-none p-0">
          <Item
            to="/videos"
            label="Daily videos"
            icon={Icon.videos}
            right={videos?.all_done ? <Chip tone="ok">Today done</Chip> : undefined}
          />
          <Item to="/cashbook" label="Cash Book" icon={Icon.cashbook} />
          <Item to="/gullak" label="Gullak (save 12% a year)" icon={Icon.gullak} />
          <Item to="/shop" label="Shop and my orders" icon={Icon.shop} />
          <Item to="/ask-doctor" label="Ask a doctor" icon={Icon.doctor} />
          <Item
            to="/complaints"
            label="Complaints"
            icon={Icon.complaints}
            right={open > 0 ? <Chip tone="wait">{open} open</Chip> : undefined}
          />
          <Item to="/profile" label="Profile and bank" icon={Icon.profile} />
        </ul>
      </Card>
      <InstallCard />
      <SectionTitle>Coming soon</SectionTitle>
      <Card flat>
        <ul className="m-0 list-none p-0">
          {['Repurchase income'].map((t) => (
            <li
              key={t}
              className="flex min-h-[58px] items-center justify-between gap-2.5 border-b border-line2 px-3.5 py-3 last:border-b-0"
            >
              <span className="text-[13px] text-mut">{t}</span>
              <Chip tone="muted">Coming soon</Chip>
            </li>
          ))}
        </ul>
      </Card>
      <SocialLinks links={company} />
      <div className="flex items-center justify-between gap-2.5">
        {company?.whatsapp_group ? (
          <a
            href={company.whatsapp_group}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold"
          >
            WhatsApp group{company.phone ? ` · ${company.phone}` : ''}
          </a>
        ) : (
          <span className="text-xs text-mut">{company?.phone ? `Help: ${company.phone}` : ''}</span>
        )}
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            endSession(qc);
            navigate('/login', { replace: true });
          }}
        >
          {Icon.logout}
          Log out
        </Button>
      </div>
    </MemberPage>
  );
}
