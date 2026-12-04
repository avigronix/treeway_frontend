import { useQuery } from '@tanstack/react-query';
import { cashbookApi } from '@/api/cashbook';
import { qk } from '@/api/keys';
import { getToken } from '@/auth/token';

/** New Cash Book notifications for the bell. Checked when a page opens or the app comes back (at most once a
 * minute), never on a timer: 5 lakh phones must not ask every few seconds. */
export function useCbUnread(enabled = true) {
  return useQuery({
    queryKey: qk.cbUnread,
    queryFn: ({ signal }) => cashbookApi.unread(signal),
    enabled: enabled && !!getToken(),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    select: (d) => d.unread,
  });
}
