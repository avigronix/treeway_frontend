import type { Approval } from '@/api/admin';
import { formatDayTime } from '@/lib/dates';
import { formatCount } from '@/lib/money';
import { CODE_RE } from '@/lib/validators';

/** The company's own ID: the root sponsor and the main admin. Shown like a member, always marked apart. */
export const COMPANY_ID = 'TW1000000';

// Pure helpers of the admin screens (unit tested in adminText.test.ts).

/** Checks the cash-PIN form. Pure, unit tested. */
export function checkIssue(code: string, qty: string, remark: string) {
  const n = Number(qty);
  return {
    code: CODE_RE.test(code.trim().toUpperCase()) ? undefined : 'Enter the member ID, like TW1234567.',
    qty: /^\d+$/.test(qty.trim()) && n >= 1 && n <= 500 ? undefined : 'Enter 1 to 500 PINs.',
    remark:
      remark.trim().length >= 3 ? undefined : 'Write why (at least 3 letters), e.g. "Cash at the office".',
  };
}

/** "18 a day", "under 1 a day", "–". Pure, unit tested. */
export function speedText(perDay: number): string {
  if (!perDay || perDay <= 0) return '–';
  if (perDay < 1) return 'under 1 a day';
  return `${formatCount(Math.round(perDay))} a day`;
}

/**
 * The status buttons on a complaint, the same moves the server allows (base.py allowedTransitions).
 * Pure, unit tested.
 */
export function nextStatuses(
  s: string,
): { to: 'In Process' | 'Resolved' | 'Closed' | 'Rejected'; text: string; kind: 'main' | 'plain' | 'bad' }[] {
  if (s === 'Submitted')
    return [
      { to: 'In Process', text: 'Start working', kind: 'main' },
      { to: 'Closed', text: 'Close', kind: 'plain' },
      { to: 'Rejected', text: 'Reject', kind: 'bad' },
    ];
  if (s === 'In Process') return [{ to: 'Resolved', text: 'Mark as solved', kind: 'main' }];
  if (s === 'Resolved') return [{ to: 'Closed', text: 'Close', kind: 'plain' }];
  return [];
}

/** Ledger types the server can reverse (routes/reverseApis.py REVERSIBLE). */
const REVERSIBLE = new Set(['level_income', 'direct_bonus', 'fund_add', 'admin_debit']);

/** "Reverse" shows only where the server would accept it. Pure, unit tested. */
export const canReverse = (r: { type: string; reversed: boolean }) => REVERSIBLE.has(r.type) && !r.reversed;

/** Ledger type in plain words for admin tables. */
export const TYPE_TEXT: Record<string, string> = {
  level_income: 'Level income',
  direct_bonus: 'Direct bonus',
  super3_income: 'Super 3 income',
  fund_add: 'Funds added',
  admin_debit: 'Admin deduction',
  reversal: 'Reverse entry',
  withdrawal: 'Withdrawal',
  withdrawal_refund: 'Withdrawal returned',
  p2p_in: 'P2P received',
  p2p_out: 'P2P sent',
  pin_buy: 'PINs bought',
  activation_product: 'Activation (product)',
  yfi_daily: 'Daily videos',
  single_leg: 'Single Leg income',
  royalty: 'Royalty',
  s3_level: 'S3 Level income',
  shop_order: 'Shop order',
  shop_refund: 'Shop refund',
};
export const typeText = (t: string) => TYPE_TEXT[t] ?? t.replace(/_/g, ' ');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-10" → "October 2026"-style short label "Oct 2026". */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[(m ?? 1) - 1]} ${y}`;
}

/** The last n month keys (YYYY-MM), newest first, from an IST day key (YYYY-MM-DD). Pure, unit tested. */
export function lastMonths(todayKey: string, n: number): string[] {
  let [y, m] = todayKey.split('-').map(Number) as [number, number];
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  }
  return out;
}

/** Indian financial year (April–March) of an IST day key: 2026-10-16 → "2026-27", 2027-02-01 → "2026-27". */
export function fyOf(todayKey: string): string {
  const [y, m] = todayKey.split('-').map(Number) as [number, number];
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/** This and the previous financial years, newest first. */
export const lastFys = (todayKey: string, n: number) => {
  const first = Number(fyOf(todayKey).slice(0, 4));
  return Array.from(
    { length: n },
    (_, i) => `${first - i}-${String((first - i + 1) % 100).padStart(2, '0')}`,
  );
};

/** First and last day (YYYY-MM-DD) of a month key; the last day is today when it is the running month. */
export function monthRange(key: string, todayKey: string): { from: string; to: string } {
  const [y, m] = key.split('-').map(Number) as [number, number];
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const end = `${key}-${String(days).padStart(2, '0')}`;
  return { from: `${key}-01`, to: end > todayKey ? todayKey : end };
}

/** Checks the banner form (the server checks again). Pure, unit tested. */
/** Banner start / end as the server wants it: India time "2026-10-22T18:00", '' = none. An empty time means the
 * start of the day (12:00 AM) for a start, and 11:59 PM for an end. */
export function bannerTime(date: string, time: string, end: boolean): string {
  return date ? `${date}T${time || (end ? '23:59' : '00:00')}` : '';
}

export function checkBanner(
  f: {
    title: string;
    start_date: string;
    start_time: string;
    end_date: string;
    end_time: string;
    link_url: string;
    sort_order: string;
  },
  needImage: boolean,
  hasImage: boolean,
  /** the end saved before (edit): an unchanged past end is fine (switching an ended banner off) */
  savedEnd = '',
  nowKey = '',
) {
  const n = Number(f.sort_order);
  const start = bannerTime(f.start_date, f.start_time, false);
  const end = bannerTime(f.end_date, f.end_time, true);
  return {
    title: f.title.trim().length >= 2 ? undefined : 'Write a short title (2 letters or more).',
    start: f.start_time && !f.start_date ? 'Pick the start date too.' : undefined,
    end:
      f.end_time && !f.end_date
        ? 'Pick the end date too.'
        : end && end !== savedEnd && nowKey && end <= nowKey
          ? 'That end time is already over. Pick a later one, or leave it empty.'
          : start && end && end <= start
            ? 'The end time must be after the start time.'
            : undefined,
    link_url:
      !f.link_url.trim() || /^(https:\/\/|\/)/.test(f.link_url.trim())
        ? undefined
        : 'Use an https:// link or an app path like /shop.',
    sort_order: /^\d+$/.test(f.sort_order.trim()) && n <= 1000 ? undefined : 'Enter 0 to 1000.',
    image: needImage && !hasImage ? 'Choose the banner picture.' : undefined,
  };
}

/** The server's banner state as a chip: "Live", "Scheduled · 22 Oct, 6:00 PM", "Ended", "Off". */
export function bannerChip(b: { state: 'live' | 'scheduled' | 'ended' | 'off'; starts_at: string | null }): {
  tone: 'ok' | 'wait' | 'muted';
  text: string;
} {
  if (b.state === 'live') return { tone: 'ok', text: 'Live' };
  if (b.state === 'scheduled')
    return { tone: 'wait', text: b.starts_at ? `Scheduled · ${formatDayTime(b.starts_at)}` : 'Scheduled' };
  return { tone: 'muted', text: b.state === 'ended' ? 'Ended' : 'Off' };
}

/** AdminShop tabs and the server filter each one sends. */
export const ORDER_TABS = [
  { value: 'payment', label: 'Payment to check', q: { status: 'placed', courier_status: 'pending' } },
  { value: 'pack', label: 'To pack', q: { status: 'placed', courier_status: 'approved' } },
  // Delivery payment rejected: the member pays again within 7 days, or the admin cancels (money back).
  { value: 'member', label: 'Waiting for member', q: { status: 'placed', courier_status: 'rejected' } },
  { value: 'packed', label: 'Packed', q: { status: 'packed' } },
  { value: 'shipped', label: 'On the way', q: { status: 'shipped' } },
  { value: 'delivered', label: 'Delivered', q: { status: 'delivered' } },
  { value: 'cancelled', label: 'Cancelled', q: { status: 'cancelled' } },
  { value: 'refund', label: 'Refunds due', q: { refund_due: true } },
] as const;
export type OrderTab = (typeof ORDER_TABS)[number]['value'];

/** What the admin does next with an order (the same order the server allows). Pure, unit tested. */
export function orderStep(o: {
  status: string;
  courier_status: string;
  courier_refund_due: boolean;
  courier_refunded_at: string | null;
}): 'payment' | 'pack' | 'member' | 'ship' | 'deliver' | 'refund' | 'none' {
  if (o.status === 'placed')
    return o.courier_status === 'pending' ? 'payment' : o.courier_status === 'approved' ? 'pack' : 'member';
  if (o.status === 'packed') return 'ship';
  if (o.status === 'shipped') return 'deliver';
  if (o.status === 'cancelled' && o.courier_refund_due && !o.courier_refunded_at) return 'refund';
  return 'none';
}

/** Product form (the server checks again). Pure, unit tested. */
export function checkProduct(
  f: { name: string; mrp: string; stock: string },
  isNew: boolean,
  stockNow: number,
) {
  const s = f.stock.trim();
  const n = Number(s);
  return {
    name: f.name.trim().length >= 2 ? undefined : 'Write the product name.',
    mrp:
      /^\d{1,7}(\.\d{1,2})?$/.test(f.mrp.trim()) && Number(f.mrp) > 0
        ? undefined
        : 'Enter the MRP in ₹ (at most 2 decimals).',
    stock: isNew
      ? /^\d+$/.test(s) && n <= 1_000_000
        ? undefined
        : 'Enter how many you have (0 or more).'
      : s === '' || s === '0'
        ? undefined
        : !/^-?\d+$/.test(s)
          ? 'Enter a whole number, like 20 or -5.'
          : stockNow + n < 0
            ? `Stock cannot go below 0 (now ${stockNow}).`
            : undefined,
  };
}

/**
 * One PIN code rate: ₹1–5000, or "use the state rate". ₹0 is refused here: checkout always needs a delivery
 * UTR, so a free PIN code could never order (question Q4 for bhaiya). Pure, unit tested.
 */
export function checkRate(pin: string, rate: string, useState: boolean) {
  return {
    pin: /^[1-9]\d{5}$/.test(pin.trim()) ? undefined : 'Enter a valid 6 digit PIN code.',
    rate:
      useState || (/^\d{1,4}(\.\d{1,2})?$/.test(rate.trim()) && Number(rate) >= 1 && Number(rate) <= 5000)
        ? undefined
        : 'Enter ₹1 to ₹5000.',
  };
}

/** Add doctor form (the same rules as the backend AdminCreateModel + optional BAMS no.). Pure, unit tested. */
export function checkDoctor(f: {
  full_name: string;
  mobile: string;
  email: string;
  password: string;
  bams_reg_no: string;
}) {
  const reg = f.bams_reg_no.trim().length;
  return {
    full_name: f.full_name.trim().length >= 2 ? undefined : 'Enter the full name.',
    mobile: /^[6-9]\d{9}$/.test(f.mobile) ? undefined : 'Enter a valid 10 digit mobile number.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? undefined : 'Enter a valid email.',
    password:
      f.password.length >= 8 &&
      f.password.length <= 64 &&
      /[A-Za-z]/.test(f.password) &&
      /\d/.test(f.password)
        ? undefined
        : 'Use at least 8 characters with letters and numbers.',
    // Optional (Vinay 29 Oct); when given, 3 to 40 letters like the backend.
    bams_reg_no: reg === 0 || (reg >= 3 && reg <= 40) ? undefined : 'Use 3 to 40 letters, or leave it empty.',
  };
}

/** AdminDash search "Member ID, UTR or complaint no." -> where to open it. Pure, unit tested. */
export function searchTarget(raw: string): string | null {
  const q = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!q) return null;
  if (CODE_RE.test(q)) return `/admin/members/${q}`;
  if (/^CMP\d{10}$/.test(q)) return `/admin/complaints?search=${q}`;
  return `/admin/funds?search=${encodeURIComponent(q)}`; // a UTR (or part of a name / ID): the payments list searches it
}

type PnlData = {
  joins: number;
  money_in: { turnover: number; gullak: number };
  company_income: Record<
    | 'service_charge'
    | 'company_spots_super3'
    | 'unpaid_levels_and_lapses'
    | 'p2p_fee'
    | 'admin_debits'
    | 'reversals'
    | 'single_leg_leftover'
    | 'royalty_leftover'
    | 's3_level_leftover'
    | 'gullak_charges'
    | 'autopool_company_spots',
    number
  >;
  costs: Record<
    | 'level_income_pool'
    | 'super3_share'
    | 'royalty_pools'
    | 'product_cost'
    | 'gullak_interest'
    | 'gullak_sponsor_and_autopool',
    number
  >;
  kept_out: Record<
    | 'tds'
    | 'self_help'
    | 's3_hold'
    | 's3_board_hold'
    | 's3_level_pool'
    | 'gullak_held'
    | 'autopool_held'
    | 'gullak_hold',
    number
  >;
};

/** Labels for the server's P&L numbers (no sums here: the server's `profit` is the profit). Lines at ₹0 are left
 * out, except joinings. Used by the dashboard block and AdminIncome. */
export function pnlLines(d: PnlData) {
  const ci = d.company_income;
  const k = d.kept_out;
  // A line the server did not send (an older server) is left out too: never "₹–" in the P&L.
  const shown = (rows: [string, number][]) => rows.filter(([, v], i) => i === 0 || (v !== 0 && v != null));
  return {
    moneyIn: shown([
      [`Joinings (${formatCount(d.joins)})`, d.money_in.turnover],
      ['Service charge', ci.service_charge],
      ['Super 3 company ID income', ci.company_spots_super3],
      ['Unpaid levels and lapsed income', ci.unpaid_levels_and_lapses],
      ['P2P fee', ci.p2p_fee],
      ['Admin deductions', ci.admin_debits],
      ['Reverse entries', ci.reversals],
      ['Single Leg left over', ci.single_leg_leftover],
      ['Royalty left over', ci.royalty_leftover],
      ['S3 Level left over', ci.s3_level_leftover],
      ['Gullak charges', ci.gullak_charges],
      ['Gullaks bought (₹100 each)', d.money_in.gullak],
      ['Autopool company spots', ci.autopool_company_spots],
    ]),
    moneyOut: shown([
      ['Level income', d.costs.level_income_pool],
      ["Super 3 (members' share)", d.costs.super3_share],
      ['Royalty pools', d.costs.royalty_pools],
      ['Product cost (5% of MRP)', d.costs.product_cost],
      ['Gullak interest', d.costs.gullak_interest],
      ['Gullak: ₹40 sponsor + ₹50 autopool', d.costs.gullak_sponsor_and_autopool],
    ]),
    keptAside: shown([
      ['TDS (government money)', k.tds],
      ['Self Help Fund', k.self_help],
      ["On hold (1st direct's ₹300)", k.s3_hold],
      ['Super 3 Board 8 held (needs 8 directs)', k.s3_board_hold],
      ['S3 Level pool (to be shared)', k.s3_level_pool],
      ['Gullak deposits', k.gullak_held],
      ['Autopool (waiting in the line)', k.autopool_held],
      ["Gullak sponsors' ₹40 on hold", k.gullak_hold],
    ]),
  };
}

/** Members list "Super 3" column (Vinay 21 Oct): where the member's main ID stands, from the server's numbers. */
export function super3Cell(m: {
  is_company: boolean;
  super3?: { shares: number; board: number | null; spot: number | null; finished: boolean };
}): string {
  if (m.is_company) return 'Spot #1 on every board';
  const s = m.super3;
  if (!s) return '–'; // an older server during a deploy: the list still opens
  if (s.finished) return 'All 8 boards done';
  if (s.board !== null) return `Board ${s.board}${s.spot !== null ? ` · #${formatCount(s.spot)}` : ''}`;
  if (s.shares === 1) return '1st share on hold';
  return 'Not in yet';
}

type P = Record<string, unknown>;
const str = (v: unknown) => (v == null ? '' : String(v));

/** What the waiting action is, in simple words, from its saved details. */
export function approvalText(a: Pick<Approval, 'action' | 'target' | 'payload'>): {
  title: string;
  detail: string;
  link?: { to: string; label: string };
} {
  const p = a.payload as P;
  switch (a.action) {
    case 'payment_approve':
      return {
        title: 'Approve a payment',
        detail: `Request no. ${a.target}${p.remark ? ` · "${str(p.remark)}"` : ''}`,
        link: { to: '/admin/funds', label: 'Check the receipt and UTR in Payments' },
      };
    case 'wallet_debit':
      return {
        title: 'Take money from a wallet',
        detail: `${str(p.user_code)} · ${str(p.wallet)} wallet · "${str(p.comment)}"`,
      };
    case 'pins_issue':
      return {
        title: 'Give PINs for cash',
        detail: `${str(p.qty)} PIN(s) to ${str(p.user_code)} · "${str(p.remark)}"`,
      };
    case 'reverse_entry':
      return { title: 'Reverse an entry', detail: `Entry no. ${str(p.ledger_id)} · "${str(p.reason)}"` };
    case 'withdrawal_clear':
      return {
        title: 'Clear a big withdrawal before it is paid',
        detail: `${str(p.full_name)} (${str(p.user_code)})`,
        link: { to: '/admin/withdrawals', label: 'Check the account details in Withdrawals' },
      };
    default:
      return { title: str(a.action), detail: a.target };
  }
}
