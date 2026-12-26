import { InfiniteScroll } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { FeedItemCard } from '@/components/feed-item-card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { formatDay } from '@/lib/dates';
import { useReturnToItem } from '@/hooks/use-return-to-item';
import { cn } from '@/lib/utils';
import type { FeedItem, ItemLayout, ListQuery } from '@/types';

function groupByDay(
    items: FeedItem[],
    isBySavedDate: boolean,
): [string, FeedItem[]][] {
    const days = new Map<string, FeedItem[]>();

    for (const item of items) {
        const day =
            isBySavedDate && item.savedAt
                ? `Saved ${formatDay(item.savedAt)}`
                : formatDay(item.date);
        days.set(day, [...(days.get(day) ?? []), item]);
    }

    return [...days];
}

export function FeedItemList({
    items,
    layout,
    query,
}: {
    items: FeedItem[];
    layout: ItemLayout;
    query: ListQuery;
}) {
    const list = useRef<HTMLDivElement>(null);
    const isBySavedDate = query.list === 'saved' && query.sort !== 'published';
    const focusIndex = useRef<number | null>(null);

    // Continue from the first new article instead of leaving keyboard users below all of them.
    useEffect(() => {
        const next =
            focusIndex.current === null ? undefined : items[focusIndex.current];

        if (next) {
            focusIndex.current = null;
            list.current
                ?.querySelector<HTMLElement>(`[data-item="${next.id}"]`)
                ?.focus({ preventScroll: true });
        }
    }, [items]);

    useReturnToItem(list);

    return (
        <div ref={list}>
            <InfiniteScroll
                data="items"
                manual
                onlyNext
                preserveUrl
                next={({ loading, fetch, hasMore }) =>
                    hasMore ? (
                        <div className="flex justify-center p-6">
                            <Button
                                variant="outline"
                                aria-disabled={loading}
                                onClick={() => {
                                    if (!loading) {
                                        focusIndex.current = items.length;
                                        fetch();
                                    }
                                }}
                            >
                                {loading && <Spinner />}
                                {loading ? 'Loading…' : 'Load more'}
                            </Button>
                        </div>
                    ) : (
                        <p className="p-6 text-center text-sm text-muted-foreground">
                            You’ve reached the end.
                        </p>
                    )
                }
            >
                {groupByDay(items, isBySavedDate).map(([day, dayItems]) => (
                    <section key={day} aria-label={day}>
                        <h2
                            className="border-b px-4 pt-6 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase md:px-6"
                            suppressHydrationWarning
                        >
                            {day}
                        </h2>
                        <ul
                            role="list"
                            className={cn(
                                layout === 'cards'
                                    ? 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4 px-4 py-4 md:px-6'
                                    : 'divide-y border-b',
                            )}
                        >
                            {dayItems.map((item) => (
                                <li
                                    key={item.id}
                                    data-item={item.id}
                                    tabIndex={-1}
                                    className="outline-none"
                                >
                                    <FeedItemCard
                                        item={item}
                                        layout={layout}
                                        query={query}
                                    />
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </InfiniteScroll>
        </div>
    );
}
