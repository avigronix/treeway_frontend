import { formatFullDate, formatTime } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

// The WhatsApp message after a new Cash Book entry (Vinay 4 Dec). Every number in it comes from the form the server
// accepted and the book total the server sent; nothing is worked out here.

export interface ShareEntry {
  type: 'in' | 'out';
  amount: number;
  /** "2026-11-27T13:34" from the form (no zone = India time), or an ISO time */
  when: string;
  remark: string | null;
}

const asIst = (when: string) => (/[zZ]|[+-]\d\d:\d\d$/.test(when) ? when : `${when.slice(0, 16)}:00+05:30`);

export function entryShareText(
  book: { name: string; business_name: string; balance: number },
  e: ShareEntry,
  link: string,
): string {
  const at = asIst(e.when);
  return [
    `Treeway Cash Book: ${book.name} (${book.business_name})`,
    `${e.type === 'in' ? 'Cash in' : 'Cash out'} ${formatMoney(e.amount)} on ${formatFullDate(at)}, ${formatTime(at)}`,
    ...(e.remark ? [`Remark: ${e.remark}`] : []),
    `Balance now: ${formatMoney(book.balance)}`,
    `See the book: ${link}`,
  ].join('\n');
}

/** wa.me link: to one 10-digit Indian mobile, or (no number) WhatsApp asks whom to send it to. */
export function waLink(mobile: string | null, text: string): string {
  return `https://wa.me/${mobile ? `91${mobile}` : ''}?text=${encodeURIComponent(text)}`;
}
