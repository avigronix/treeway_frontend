import { useState } from 'react';
import type { CompanyDetail } from '@/api/company';
import { Button, Sheet } from '@/components/ui';

// "Get help" on My ID Activation (bhaiya, 4 Dec: "Get help karne per WhatsApp ka bhi option aaye"): WhatsApp the
// company number with the ID and UTR already written, call it, or open the WhatsApp group. Only what the admin set.

function helpText(code: string, utr?: string | null): string {
  return `Hello Treeway, my ID is ${code}.${utr ? ` I paid for activation, UTR ${utr}.` : ''} Please help.`;
}

export function GetHelp({
  company,
  code,
  utr,
}: {
  company?: CompanyDetail;
  code: string;
  utr?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const phone = company?.phone || '';
  const group = company?.whatsapp_group || '';
  if (!phone && !group) return null;
  const link =
    'flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold no-underline';
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Get help
      </Button>
      <Sheet open={open} title="Get help" onClose={() => setOpen(false)}>
        <span className="text-[13.5px] text-mut">
          Our team answers on WhatsApp. Your ID is written for you.
        </span>
        {phone && (
          <a
            href={`https://wa.me/91${phone}?text=${encodeURIComponent(helpText(code, utr))}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${link} bg-[#25D366] text-white hover:bg-[#1ebe5b]`}
          >
            WhatsApp us
          </a>
        )}
        {phone && (
          <a href={`tel:${phone}`} className={`${link} border-[1.5px] border-g bg-white text-g`}>
            Call {phone}
          </a>
        )}
        {group && (
          <a
            href={group}
            target="_blank"
            rel="noopener noreferrer"
            className={`${link} border-[1.5px] border-g bg-white text-g`}
          >
            WhatsApp group
          </a>
        )}
      </Sheet>
    </>
  );
}
