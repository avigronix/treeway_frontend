import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/keys';
import { usersApi, type Me } from '@/api/users';
import { Button, ErrorBox, FilePicker, Note, OtpInput, Sheet, Skeleton, TextField } from '@/components/ui';
import { useFileBlob } from '@/lib/useFileBlob';
import { useSingleFlight } from '@/lib/useSingleFlight';
import * as v from '@/lib/validators';
import { upiProblem } from '@/features/money/moneyForm';

// UPI for withdrawals (Vinay, 4 Dec): a UPI ID and / or a QR picture, as well as or instead of the bank. Needs an
// email OTP; like the bank, withdrawals pause 24 hours after it (bhaiya 7 Dec). The server checks again and its answer wins.

/** My saved QR (private file, fetched with my token). */
function MyQr({ path }: { path: string }) {
  const f = useFileBlob(path);
  if (f.error) return <span className="text-[13px] font-semibold text-b">The QR could not be loaded.</span>;
  if (!f.url) return <Skeleton className="size-36 rounded-[10px]" />;
  return (
    <img
      src={f.url}
      alt="Your UPI QR now"
      className="size-36 rounded-[10px] border border-line bg-white object-contain"
    />
  );
}

export function UpiForm({ me }: { me: Me }) {
  const qc = useQueryClient();
  const [upi, setUpi] = useState(me.upi_id ?? '');
  const [pan, setPan] = useState(me.pan ?? '');
  const [qr, setQr] = useState<File | null>(null);
  const [qrErr, setQrErr] = useState<string | null>(null);
  const [removeQr, setRemoveQr] = useState(false);
  const [errs, setErrs] = useState<{ upi?: string; pan?: string }>({});
  const [otpTo, setOtpTo] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const hadUpi = !!(me.upi_id || me.upi_qr);
  const keepsQr = !!me.upi_qr && !removeQr;

  const [askOtp, asking] = useSingleFlight(async () => {
    setError(null);
    setSaved(null);
    const p = me.pan ? null : v.pan.safeParse(pan);
    const e = {
      upi:
        upiProblem(upi) ||
        (!upi.trim() && !qr && !keepsQr && !hadUpi ? 'Enter your UPI ID or add your QR.' : ''),
      pan: !p || p.success ? '' : (p.error.issues[0]?.message ?? 'Enter a valid PAN.'),
    };
    setErrs(e);
    if (e.upi || e.pan || qrErr) return;
    try {
      const r = await usersApi.upiOtp();
      setOtp('');
      setOtpTo(r.email);
    } catch (err) {
      setError(err);
    }
  });

  const [confirm, confirming] = useSingleFlight(async () => {
    setError(null);
    try {
      const msg = await usersApi.saveUpi(
        { upi_id: upi.replace(/\s+/g, '').toLowerCase(), pan: me.pan ? '' : pan.trim().toUpperCase(), otp },
        qr,
        removeQr,
      );
      await qc.invalidateQueries({ queryKey: qk.me });
      setOtpTo(null);
      setQr(null);
      setRemoveQr(false);
      setSaved(`${msg || 'UPI details saved.'} Withdrawals pause for 24 hours.`);
    } catch (err) {
      // Wrong / old OTP or no answer: refresh what the server has; never send it again by itself.
      await qc.invalidateQueries({ queryKey: qk.me });
      setError(err);
    }
  });

  return (
    <form
      noValidate
      aria-label="UPI for withdrawals"
      className="flex flex-col gap-3 border-t border-line pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        void askOtp();
      }}
    >
      <b className="text-[15px]">UPI for withdrawals</b>
      <Note>
        Our team can also pay you by UPI. Give your UPI ID, your QR, or both. To change it you need an OTP,
        and withdrawals pause for 24 hours.
      </Note>
      <TextField
        label="UPI ID"
        autoCapitalize="none"
        autoComplete="off"
        placeholder="name@okaxis"
        value={upi}
        onChange={(e) => {
          setUpi(e.target.value);
          setSaved(null);
        }}
        error={errs.upi}
      />
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-lab">UPI QR photo</span>
        {me.upi_qr && !qr && !removeQr ? (
          <div className="flex items-center gap-3">
            <MyQr path={me.upi_qr} />
            <Button size="sm" variant="danger" onClick={() => setRemoveQr(true)}>
              Remove QR
            </Button>
          </div>
        ) : removeQr ? (
          <Note tone="warn">
            The QR will be removed when you save.{' '}
            <button
              type="button"
              className="cursor-pointer border-0 bg-transparent p-0 font-bold text-g underline"
              onClick={() => setRemoveQr(false)}
            >
              Keep it
            </button>
          </Note>
        ) : null}
        <FilePicker
          label={me.upi_qr ? 'Upload a new QR' : 'Upload your QR'}
          imagesOnly
          file={qr}
          error={qrErr}
          disabled={confirming}
          onChange={(file, problem) => {
            setQr(file);
            setQrErr(problem);
            if (file) setRemoveQr(false);
            setSaved(null);
          }}
        />
      </div>
      {me.pan ? null : (
        <TextField
          label="PAN number (needed for tax)"
          autoCapitalize="characters"
          value={pan}
          onChange={(e) => setPan(e.target.value)}
          error={errs.pan}
        />
      )}
      {error && !otpTo ? <ErrorBox error={error} /> : null}
      {saved && <Note role="status">{saved}</Note>}
      <Button type="submit" busy={asking}>
        Save UPI details
      </Button>
      <Sheet open={!!otpTo} onClose={() => setOtpTo(null)} title="Enter OTP" locked={confirming}>
        <span className="text-[13px]">We sent a 6-digit OTP to {otpTo}</span>
        <OtpInput value={otp} onChange={setOtp} focusOnMount />
        <span className="text-xs text-mut">OTP works for 5 minutes</span>
        {error ? <ErrorBox error={error} /> : null}
        <Button busy={confirming} disabled={otp.length !== 6} onClick={confirm}>
          Confirm and save
        </Button>
      </Sheet>
    </form>
  );
}
