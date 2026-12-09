import { UPI_RE } from '@/lib/validators';

// Pure helpers for the money forms (unit tested). The server decides every limit, fee and balance; these only
// give the member a fast, clear hint. Rupee text is handled as text (no float maths).

/** "1,000.50" / "1000.5" -> 1000.5; null if not ₹ with at most 2 decimals (or 0). */
export function parseAmount(text: string): number | null {
  const t = text.replace(/[,\s₹]/g, '');
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 ? n : null;
}

/** Server rupees -> what goes in the amount box: 4860.5 -> "4860.50", 2000 -> "2000". */
export function amountText(rupees: number): string {
  const s = rupees.toFixed(2);
  return s.endsWith('.00') ? s.slice(0, -3) : s;
}

/** The amount in paise, exactly (for comparing with limits): "200.10" -> 20010. */
export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/** Fee preview: like the server's percent_of (rounds DOWN to the paisa). A hint only; the server's answer wins. */
export function feePreview(amount: number, feePercent: number): { fee: number; gets: number } {
  const paise = toPaise(amount);
  const fee = Math.floor((paise * feePercent) / 100);
  return { fee: fee / 100, gets: (paise - fee) / 100 };
}

export type AmountCheck = { ok: true; amount: number } | { ok: false; error: string };

/** min / max / balance hints, all in exact paise. */
export function checkAmount(
  text: string,
  { min, max, balance, step }: { min?: number; max?: number; balance?: number; step?: number },
): AmountCheck {
  const fmt = (n: number) => `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)}`;
  if (!text.trim()) return { ok: false, error: min ? `Type the amount (minimum ${fmt(min)}).` : 'Type the amount.' };
  const a = parseAmount(text);
  if (a === null) return { ok: false, error: 'Enter the amount in ₹ (at most 2 decimals).' };
  if (min !== undefined && toPaise(a) < toPaise(min)) return { ok: false, error: `Minimum is ${fmt(min)}.` };
  // Withdrawals only in multiples of ₹100 (Vinay 8 Dec); the same words as the server.
  if (step && toPaise(step) > 0 && toPaise(a) % toPaise(step) !== 0) {
    const s = toPaise(step);
    const first = Math.ceil(toPaise(min ?? step) / s) * s;
    const like = [0, 1, 2].map((i) => fmt((first + i * s) / 100)).join(', ');
    return { ok: false, error: `Withdraw in multiples of ${fmt(step)}, like ${like}.` };
  }
  if (max !== undefined && toPaise(a) > toPaise(max)) return { ok: false, error: `Maximum is ${fmt(max)}.` };
  if (balance !== undefined && toPaise(a) > toPaise(balance))
    return { ok: false, error: `You have only ${fmt(balance)} in your Income Wallet.` };
  return { ok: true, amount: a };
}

/** Hours left of the 24 h withdrawal pause after a bank, UPI or QR change (bhaiya 7 Dec; a hint, the server
 * decides). Pass every "changed at" time; the latest one counts. */
export function bankHoldHoursLeft(
  changedAt: string | null | undefined | (string | null | undefined)[],
  now = Date.now(),
): number {
  const times = (Array.isArray(changedAt) ? changedAt : [changedAt]).filter((t): t is string => !!t);
  if (!times.length) return 0;
  const left = Math.max(...times.map((t) => new Date(t).getTime())) + 24 * 3600_000 - now;
  return left > 0 ? Math.ceil(left / 3600_000) : 0;
}

/** Where a withdrawal can be paid (a hint for the screen; the server decides): PAN plus bank OR UPI (Vinay 4 Dec). */
export function canBePaid(
  me:
    | {
        pan?: string | null;
        bank_account?: string | null;
        bank_ifsc?: string | null;
        upi_id?: string | null;
        upi_qr?: string | null;
      }
    | null
    | undefined,
): boolean {
  if (!me?.pan) return false;
  return !!(me.bank_account && me.bank_ifsc) || !!me.upi_id || !!me.upi_qr;
}

/** "" = fine. An empty UPI ID is fine (a QR alone is enough); same rule as UPI_RE on the server. */
export function upiProblem(upi: string): string {
  const t = upi.replace(/\s+/g, '');
  return t && !UPI_RE.test(t) ? 'UPI ID looks wrong (example: name@okaxis).' : '';
}

/** The biggest amount of the balance that can be withdrawn in steps (₹455.68 in ₹100s -> 400), or null when that is
 * under the minimum. Only for the "All" button; the server decides. */
export function allInSteps(balance: number, step: number | undefined, min = 0): number | null {
  const s = step ? toPaise(step) : 1;
  const p = Math.floor(toPaise(balance) / s) * s;
  return p > 0 && p >= toPaise(min) ? p / 100 : null;
}
