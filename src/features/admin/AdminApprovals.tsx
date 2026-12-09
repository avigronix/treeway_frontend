import { useState } from 'react';
import { Link } from 'react-router';
import { adminApi, type Approval } from '@/api/admin';
import {
  Button,
  Chip,
  Empty,
  ErrorBox,
  Money,
  Note,
  Sheet,
  SkeletonList,
  TextAreaField,
} from '@/components/ui';
import { formatWhen } from '@/lib/dates';
import { useSingleFlight } from '@/lib/useSingleFlight';
import { useAdminRefresh, useApprovals } from './adminData';
import { AdminTitle, Panel } from './AdminParts';
import { approvalText } from './adminText';

// "Second admin" (bhaiya, 7 Dec): with 2-admin approval on, a big action waits here until a DIFFERENT admin says
// yes (it then runs exactly as asked) or no (nothing is done). The admin who asked only sees it waiting.

function Row({ a, onDone }: { a: Approval; onDone: (msg: string) => void }) {
  const refresh = useAdminRefresh();
  const t = approvalText(a);
  const [noOpen, setNoOpen] = useState(false);
  const [why, setWhy] = useState('');
  const [whyErr, setWhyErr] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  const [decide, busy] = useSingleFlight(async (action: 'approve' | 'reject') => {
    setError(null);
    if (action === 'reject' && why.trim().length < 3) {
      setWhyErr('Write why (at least 3 letters).');
      return;
    }
    try {
      await adminApi.decideApproval(a.id, action, why.trim());
      setNoOpen(false);
      onDone(action === 'approve' ? `${t.title}: done.` : `${t.title}: rejected. Nothing was done.`);
    } catch (e) {
      setError(e);
    } finally {
      await refresh(); // a lost answer may have worked: never send it again by itself
    }
  });

  return (
    <article className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 flex-col">
          <b className="text-[15px]">{t.title}</b>
          <span className="text-[13px]">{t.detail}</span>
          <span className="text-[12.5px] text-mut">
            Asked by {a.requested_by_name} · {formatWhen(a.created_at)}
          </span>
        </div>
        <b className="num text-[20px]">
          <Money value={a.amount} />
        </b>
      </div>
      {t.link ? (
        <Link to={t.link.to} className="text-[13px] font-semibold text-g">
          {t.link.label}
        </Link>
      ) : null}
      {error && !noOpen ? <ErrorBox error={error} /> : null}
      {a.i_can_decide ? (
        <div className="grid grid-cols-2 gap-2.5">
          <Button busy={busy} onClick={() => decide('approve')}>
            Yes, approve
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => setNoOpen(true)}>
            No
          </Button>
        </div>
      ) : (
        <Chip tone="wait">You asked: another admin must decide</Chip>
      )}
      <Sheet open={noOpen} onClose={() => setNoOpen(false)} title="Not approved: why?" locked={busy}>
        <Note>Nothing is done. The admin who asked sees your reason.</Note>
        <TextAreaField
          label="Reason"
          value={why}
          onChange={(e) => (setWhy(e.target.value), setWhyErr(null))}
          error={whyErr}
        />
        {error ? <ErrorBox error={error} /> : null}
        <Button busy={busy} onClick={() => decide('reject')}>
          Send
        </Button>
      </Sheet>
    </article>
  );
}

export default function AdminApprovals() {
  const list = useApprovals();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <>
      <AdminTitle title="Second admin" sub="Big actions wait here until a different admin says yes" />
      {msg ? (
        <Note role="status" tone="info">
          {msg}
        </Note>
      ) : null}
      <Panel>
        {list.isError ? (
          <ErrorBox error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <SkeletonList rows={3} />
        ) : list.data.rows.length === 0 ? (
          <Empty title="Nothing is waiting for a second admin." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {list.data.rows.map((a) => (
              <Row key={a.id} a={a} onDone={setMsg} />
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}
