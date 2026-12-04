import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { cashbookApi } from '@/api/cashbook';
import { qk } from '@/api/keys';
import { Button, Card, Chip, Empty, ErrorBox, Money, SkeletonList } from '@/components/ui';
import { formatWhen } from '@/lib/dates';

// Cash Book → Updates (Vinay 4 Dec): new entries in books shared with me, newest first, as they are now (an edited
// amount shows the new one; a deleted entry is gone). Opening this tab marks them read; "New" stays on this visit.

export function Updates({ base }: { base: string }) {
  const qc = useQueryClient();
  const list = useInfiniteQuery({
    queryKey: qk.cbUpdates,
    queryFn: ({ pageParam, signal }) => cashbookApi.notifications(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
  const rows = list.data?.pages.flatMap((p) => p.rows) ?? [];
  const hasNew = rows.some((r) => !r.read_at);
  const marked = useRef(false);
  useEffect(() => {
    if (!hasNew || marked.current) return;
    marked.current = true;
    // Once per visit; only the bell count refreshes, so the "New" chips stay until the next visit.
    void cashbookApi
      .markRead()
      .then(() => qc.invalidateQueries({ queryKey: qk.cbUnread }))
      .catch(() => {
        marked.current = false;
      });
  }, [hasNew, qc]);

  if (list.isPending) return <SkeletonList rows={4} />;
  if (list.isError) return <ErrorBox error={list.error} onRetry={() => list.refetch()} />;
  if (!rows.length)
    return (
      <Empty
        title="No updates yet"
        text="When someone adds cash in or cash out to a book shared with you, it shows here."
      />
    );
  return (
    <div className="flex flex-col gap-3">
      <Card flat>
        <ul className="m-0 list-none p-0">
          {rows.map((r) => (
            <li key={r.id} className="border-b border-line2 last:border-b-0">
              <Link
                to={`${base}?tab=shared&book=${r.book_id}`}
                className="flex min-h-[64px] items-center gap-2.5 px-3.5 py-2.5 text-ink no-underline hover:bg-tint"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <b className="text-sm">
                    {r.owner_name ?? r.owner_mobile} added {r.type === 'in' ? 'cash in' : 'cash out'}
                  </b>
                  <span className="truncate text-xs text-mut">
                    {r.book_name} · {r.business_name}
                    {r.remark ? ` · ${r.remark}` : ''}
                  </span>
                  <span className="text-xs text-mut">{formatWhen(r.created_at)}</span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <Money value={r.type === 'in' ? r.amount : -r.amount} colored />
                  {!r.read_at && <Chip tone="wait">New</Chip>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      {list.hasNextPage && (
        <Button variant="ghost" size="md" busy={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
          Show more
        </Button>
      )}
    </div>
  );
}
