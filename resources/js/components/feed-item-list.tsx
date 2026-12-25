import { InfiniteScroll } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { FeedItemCard } from '@/components/feed-item-card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { formatDay } from '@/lib/dates';
import { restoreList } from '@/lib/read-state';
import type { FeedItem, ItemScope } from '@/types';

function groupByDay(items: FeedItem[]): [string, FeedItem[]][] {
    const days = new Map<string, FeedItem[]>();

    for (const item of items) {
        const day = formatDay(item.date);
        days.set(day, [...(days.get(day) ?? []), item]);
    }

    return [...days];
}

export function FeedItemList({
    items,
    scope,
    filter,
}: {
    items: FeedItem[];
    scope: ItemScope;
    filter: 'all' | 'unread';
}) {
    const list = useRef<HTMLDivElement>(null);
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

    // Someone who comes back from the reader continues at the article they opened.
    useEffect(() => {
        const itemId = restoreList();

        if (itemId !== null) {
            list.current
                ?.querySelector<HTMLElement>(`[data-item="${itemId}"]`)
                ?.focus({ preventScroll: true });
        }
    }, []);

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
                {groupByDay(items).map(([day, dayItems]) => (
                    <section key={day} aria-label={day}>
                        <h2
                            className="border-b bg-background px-4 pt-6 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase md:px-6"
                            suppressHydrationWarning
                        >
                            {day}
                        </h2>
                        <ul role="list" className="divide-y border-b">
                            {dayItems.map((item) => (
                                <li
                                    key={item.id}
                                    data-item={item.id}
                                    tabIndex={-1}
                                    className="outline-none"
                                >
                                    <FeedItemCard
                                        item={item}
                                        scope={scope}
                                        filter={filter}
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
