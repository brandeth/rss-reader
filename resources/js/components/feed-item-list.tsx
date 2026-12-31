import { InfiniteScroll } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { FeedItemCard } from '@/components/feed-item-card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { formatDay } from '@/lib/dates';
import { useItemShortcuts } from '@/hooks/use-item-shortcuts';
import { useReturnToItem } from '@/hooks/use-return-to-item';
import { findRows, findSelectedRow, selectRow } from '@/lib/item-rows';
import { cn } from '@/lib/utils';
import type { FeedItem, ItemLayout, ListQuery } from '@/types';

/** A day with fewer articles does not fill the row below its lead. */
const MIN_ITEMS_WITH_LEAD = 3;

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
    // The newest article is not more important than the other results of a search.
    const hasLeads = layout === 'cards' && !query.search;
    const focusIndex = useRef<number | null>(null);

    // Continue from the first new article instead of leaving keyboard users below all of them.
    useEffect(() => {
        const next =
            focusIndex.current === null ? undefined : items[focusIndex.current];

        if (next) {
            focusIndex.current = null;
            const row = findRows(list.current).find(
                (other) => other.dataset.item === String(next.id),
            );

            // The button makes room for the new articles, but a selected article is above them.
            if (row && findSelectedRow(list.current)) {
                selectRow(row);
            } else {
                row?.focus({ preventScroll: true });
            }
        }
    }, [items]);

    // Every article gets another height, so the selected one can end up far away.
    useEffect(() => {
        findSelectedRow(list.current)?.scrollIntoView({ block: 'nearest' });
    }, [layout]);

    useReturnToItem(list);
    useItemShortcuts(list, items);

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
                                data-load-more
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
                            className="flex items-center gap-4 px-4 pt-6 pb-2 text-xs font-semibold tracking-widest text-selected-foreground uppercase after:h-px after:flex-1 after:bg-border md:px-6"
                            suppressHydrationWarning
                        >
                            {day}
                        </h2>
                        <ul
                            role="list"
                            className={cn(
                                layout === 'cards'
                                    ? 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4 px-4 py-4 md:px-6'
                                    : 'divide-y border-b',
                            )}
                        >
                            {dayItems.map((item, index) => {
                                const isLead =
                                    hasLeads &&
                                    index === 0 &&
                                    dayItems.length >= MIN_ITEMS_WITH_LEAD;

                                return (
                                    <li
                                        key={item.id}
                                        data-item={item.id}
                                        tabIndex={-1}
                                        className={cn(
                                            'scroll-mt-2 scroll-mb-16',
                                            layout === 'cards'
                                                ? 'rounded-lg'
                                                : '-outline-offset-2!',
                                            isLead && 'col-span-full',
                                        )}
                                    >
                                        <FeedItemCard
                                            item={item}
                                            layout={layout}
                                            query={query}
                                            isLead={isLead}
                                        />
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}
            </InfiniteScroll>
        </div>
    );
}
