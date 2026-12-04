import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { gullakApi, type GullakDeposit, type GullakView } from '@/api/gullak';
import { qk } from '@/api/keys';
import {
  Button,
  Card,
  Chip,
  Empty,
  ErrorBox,
  FilePicker,
  Hero,
  KeyValue,
  Money,
  Note,
  Sheet,
  SkeletonList,
  TextField,
} from '@/components/ui';
import { formatFullDate, formatWhen } from '@/lib/dates';
import { formatCount, formatMoney } from '@/lib/money';
import { useSingleFlight } from '@/lib/useSingleFlight';
import { UPI_UTR_HELP } from '@/lib/validators';
import { useWalletSummary } from '@/features/member/data';
import { MemberPage } from '@/features/member/MemberPage';
import { useMyRequests } from '@/features/money/data';
import { checkAmount } from '@/features/money/moneyForm';
import { CompanyPay } from '@/features/money/PayDetails';
import { useUtrSend } from '@/features/money/useUtrSend';
import { useGullak } from './useGullak';

// Gullak (Vinay + bhaiya, 4 Dec). Before buying: what the ₹100 does and the UPI form (active or inactive ID).
// After: my savings (own earnings from the Income Wallet, no charge, 12% a year after 6 months) and my autopool
// spots. Every number comes from the server; buttons send once and the screen refreshes after each action.

export default function Gullak() {
  const g = useGullak();
  return (
    <MemberPage narrow title="Gullak" subtitle="₹100 once · save your earnings · autopool" back="/more">
      {g.isError ? (
        <ErrorBox error={g.error} onRetry={() => g.refetch()} />
      ) : !g.data ? (
        <SkeletonList rows={3} />
      ) : g.data.opened_at ? (
        <>
          <Savings g={g.data} />
          <Autopool g={g.data} />
        </>
      ) : (
        <Buy g={g.data} />
      )}
    </MemberPage>
  );
}

function Buy({ g }: { g: GullakView }) {
  const qc = useQueryClient();
  const requests = useMyRequests('gullak');
  const f = useUtrSend(requests);
  const req = g.request;
  const waiting = req?.status === 'pending';
  return (
    <>
      <Hero className="gap-2">
        <span className="text-[13.5px] text-[#D6E8D0]">Your Gullak</span>
        <span className="text-[30px] leading-[1.1] font-bold">{formatMoney(g.price)} once</span>
        <span className="text-[13px] text-[#D6E8D0]">Even before your ID is active</span>
      </Hero>
      <Card className="gap-2 text-[13.5px]">
        <b className="text-[14.5px]">What you get</b>
        <ul className="m-0 flex flex-col gap-1.5 pl-5">
          <li>
            Save your own earnings from the Income Wallet: <b>no charge</b>,{' '}
            <b>{g.interest_percent}% a year</b> (no interest if taken out before {g.min_months} months).
          </li>
          <li>A spot in the autopool line. When 2 come under your spot, you get ₹50 and a new spot.</li>
          <li>₹50 of your ₹100 goes to your sponsor; ₹50 goes into the autopool.</li>
        </ul>
      </Card>
      {!g.enabled ? (
        <Note tone="warn">Gullak is closed right now. Please try again later.</Note>
      ) : waiting ? (
        <Note role="status" tone="info">
          Your ₹100 payment (UTR {req.utr}) is being checked. Your Gullak opens when our team approves it.
        </Note>
      ) : (
        <>
          {req?.status === 'rejected' && (
            <Note tone="warn">
              Your last payment was not approved{req.admin_remark ? `: ${req.admin_remark}` : ''}. Please send
              it again.
            </Note>
          )}
          <Card className="gap-3">
            <h2 className="m-0 text-[14.5px] font-bold">Pay {formatMoney(g.price)} to the company</h2>
            <CompanyPay />
          </Card>
          <form
            noValidate
            aria-label="Gullak payment"
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void f
                .send({ purpose: 'gullak' }, 'Request sent. Your Gullak opens when our team approves it.')
                .then(() => qc.invalidateQueries({ queryKey: qk.gullak }));
            }}
          >
            <TextField
              label="UTR (12 digits)"
              help={UPI_UTR_HELP}
              inputMode="numeric"
              autoComplete="off"
              value={f.utr}
              onChange={(e) => f.setUtr(e.target.value)}
              error={f.utrErr}
            />
            <FilePicker
              label="Payment receipt or screenshot"
              file={f.file}
              error={f.fileErr}
              disabled={f.sending}
              onChange={f.setFile}
            />
            {f.error ? <ErrorBox error={f.error} /> : null}
            {f.done && (
              <Note role="status" tone="info">
                {f.done}
              </Note>
            )}
            <Button type="submit" busy={f.sending}>
              Send {formatMoney(g.price)} request
            </Button>
          </form>
        </>
      )}
    </>
  );
}

function Savings({ g }: { g: GullakView }) {
  const qc = useQueryClient();
  const wallet = useWalletSummary();
  const income = wallet.data?.income;
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [done, setDone] = useState<string | null>(null);
  const [taking, setTaking] = useState<GullakDeposit | null>(null);
  const min = 100;

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.gullak }),
      qc.invalidateQueries({ queryKey: qk.wallet }),
    ]);

  const [put, putting] = useSingleFlight(async () => {
    setError(null);
    setDone(null);
    const c = checkAmount(text, { min, balance: income });
    setErr(c.ok ? null : c.error);
    if (!c.ok) return;
    try {
      const r = await gullakApi.deposit(c.amount);
      setText('');
      setDone(`${formatMoney(r.amount)} is in your Gullak now.`);
    } catch (e) {
      setError(e); // a lost answer: the refresh below shows whether it went in; never sent again by itself
    } finally {
      await refresh();
    }
  });

  const active = g.deposits.filter((d) => d.status === 'active');
  return (
    <>
      <Hero className="gap-1.5">
        <span className="text-[13.5px] text-[#D6E8D0]">In my Gullak</span>
        <span className="text-[34px] leading-[1.1] font-bold">
          <Money value={g.balance} />
        </span>
        <span className="text-[13px] text-[#D6E8D0]">
          Interest if taken out today: {formatMoney(g.interest_if_all_withdrawn_today)} · {g.interest_percent}
          % a year after {g.min_months} months
        </span>
      </Hero>
      <Card className="gap-3">
        <h2 className="m-0 text-[14.5px] font-bold">Put money in</h2>
        <span className="text-[13px] text-mut">
          From your Income Wallet (your own earnings){income !== undefined ? `: ${formatMoney(income)}` : ''}.
          No charge.
        </span>
        <TextField
          label={`Amount (₹) · minimum ${formatMoney(min)}`}
          inputMode="decimal"
          autoComplete="off"
          value={text}
          disabled={!g.enabled}
          onChange={(e) => {
            setText(e.target.value);
            setErr(null);
            setDone(null);
          }}
          error={err}
        />
        {!g.enabled && (
          <Note tone="warn">Putting money in is closed right now. You can always take it out.</Note>
        )}
        {error ? <ErrorBox error={error} /> : null}
        {done && (
          <Note role="status" tone="info">
            {done}
          </Note>
        )}
        <Button busy={putting} disabled={!g.enabled} onClick={put}>
          Put in Gullak
        </Button>
      </Card>

      <h2 className="m-0 text-[14.5px] font-bold">My savings</h2>
      {g.deposits.length === 0 ? (
        <Empty
          title="Nothing saved yet"
          text="Put some of your earnings in. It grows 12% a year after 6 months."
        />
      ) : (
        <Card flat>
          <ul className="m-0 list-none p-0">
            {g.deposits.map((d) => (
              <li
                key={d.id}
                className="flex min-h-[64px] items-center justify-between gap-2.5 border-b border-line2 px-3.5 py-2.5 last:border-b-0"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <b className="num">
                    <Money value={d.amount} />
                  </b>
                  <span className="text-xs text-mut">
                    {d.status === 'active'
                      ? `Put in ${formatFullDate(d.created_at)} · interest from ${formatFullDate(d.interest_from)}`
                      : `Taken out ${d.withdrawn_at ? formatWhen(d.withdrawn_at) : ''}${d.interest_paid ? ` · interest ${formatMoney(d.interest_paid)}` : ''}`}
                  </span>
                </span>
                {d.status === 'active' ? (
                  <Button size="sm" variant="ghost" onClick={() => setTaking(d)}>
                    Take out
                  </Button>
                ) : (
                  <Chip tone="muted">Taken out</Chip>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {active.length > 0 && taking && (
        <TakeOut d={taking} rate={g.interest_percent} onClose={() => setTaking(null)} onDone={refresh} />
      )}
    </>
  );
}

function TakeOut({
  d,
  rate,
  onClose,
  onDone,
}: {
  d: GullakDeposit;
  rate: number;
  onClose: () => void;
  onDone: () => Promise<unknown>;
}) {
  const [error, setError] = useState<unknown>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const early = !d.interest_if_withdrawn_today;
  const [go, going] = useSingleFlight(async () => {
    setError(null);
    try {
      const r = await gullakApi.withdraw(d.id);
      setMsg(`${formatMoney(r.data.to_income_wallet)} is back in your Income Wallet.`);
    } catch (e) {
      setError(e);
    } finally {
      await onDone();
    }
  });
  return (
    <Sheet open title="Take this money out?" onClose={onClose} locked={going}>
      <div className="flex flex-col gap-1.5 rounded-xl bg-bg p-3 text-sm">
        <KeyValue k="Saved">
          <Money value={d.amount} />
        </KeyValue>
        <KeyValue k="Interest">
          {early ? 'None' : <Money value={d.interest_if_withdrawn_today ?? 0} />}
        </KeyValue>
      </div>
      {early && (
        <Note tone="warn">
          No interest: it is before {formatFullDate(d.interest_from)}. Keep it till then to get {rate}% a
          year.
        </Note>
      )}
      {error ? <ErrorBox error={error} /> : null}
      {msg ? (
        <>
          <Note role="status" tone="info">
            {msg}
          </Note>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </>
      ) : (
        <Button busy={going} onClick={go}>
          Take out to Income Wallet
        </Button>
      )}
    </Sheet>
  );
}

function Autopool({ g }: { g: GullakView }) {
  const a = g.autopool;
  return (
    <>
      <h2 className="m-0 text-[14.5px] font-bold">My autopool</h2>
      <Card className="gap-2">
        <span className="text-[13px] text-mut">
          One line for everyone. When 2 come under a spot, its owner gets ₹50 (₹45 after the 10% cut) and a
          new spot at the start of the next row. Line so far: {formatCount(a.line_spots)} spots.
        </span>
        <div className="flex flex-col gap-1.5 text-sm">
          <KeyValue k="My spots">
            {formatCount(a.spot_count)} · {formatCount(a.full_spots)} full
          </KeyValue>
          <KeyValue k="Earned from autopool">
            <Money value={a.autopool_earned} />
          </KeyValue>
          <KeyValue k="Earned from my directs' Gullaks">
            <Money value={a.direct_earned} />
          </KeyValue>
        </div>
        {a.held_count > 0 && (
          <Note tone="warn">
            {formatMoney(a.held_for_me)} from{' '}
            {a.held_count === 1 ? "1 direct's Gullak" : `${a.held_count} directs' Gullaks`} is waiting. It
            comes to your Income Wallet (after the 10% cut) when your ID is active.
          </Note>
        )}
      </Card>
      {a.spots.length === 0 ? (
        <Empty title="No spot yet" />
      ) : (
        <Card flat>
          <ul aria-label="My autopool spots" className="m-0 list-none p-0">
            {a.spots.map((s) => (
              <li
                key={s.position}
                className="flex min-h-[54px] items-center justify-between gap-2.5 border-b border-line2 px-3.5 py-2 last:border-b-0"
              >
                <span className="flex flex-col">
                  <b className="text-sm">Spot #{formatCount(s.position)}</b>
                  <span className="text-xs text-mut">
                    Row {s.level} · {s.kind === 'bought' ? 'my Gullak' : 'new spot'} ·{' '}
                    {formatWhen(s.created_at)}
                  </span>
                </span>
                {s.children === 2 ? (
                  <Chip tone="ok">Full · ₹50 paid</Chip>
                ) : (
                  <Chip tone="wait">{s.children} of 2 below</Chip>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
