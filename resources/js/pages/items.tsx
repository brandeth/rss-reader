import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowUp, CheckCheck, RefreshCw, Rss } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FeedItemList } from '@/components/feed-item-list';
import { FeedSummary } from '@/components/feed-summary';
import { LayoutSwitch } from '@/components/layout-switch';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import { useNewItems } from '@/hooks/use-new-items';
import { markAllAsRead } from '@/lib/read-state';
import { cn } from '@/lib/utils';
import { discover } from '@/routes';
import { create, refreshAll } from '@/routes/subscriptions';
import type { ItemsPageProps } from '@/types';

const filters = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
] as const;

const EXPECT_ITEMS_FOR_MS = 45_000;

export default function Items({
    title,
    scope,
    filter,
    followsFeeds,
    isFetching,
    lastUpdatedAt,
    latestItemId,
    newItemCount = 0,
    unreadCount,
    items,
    feed,
}: ItemsPageProps) {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const isEmpty = items.data.length === 0;
    const page = usePage();
    const [path] = page.url.split('?');
    const { layout } = page.props.auth.user;

    useNewItems(latestItemId, isRefreshing || isFetching);

    useEffect(() => {
        if (!isRefreshing) {
            return;
        }

        const timeout = window.setTimeout(
            () => setIsRefreshing(false),
            EXPECT_ITEMS_FOR_MS,
        );

        return () => window.clearTimeout(timeout);
    }, [isRefreshing]);

    // An empty page has nothing to disturb, so new articles can appear by themselves.
    useEffect(() => {
        if (isEmpty && newItemCount > 0) {
            router.reload();
        }
    }, [isEmpty, newItemCount]);

    const showNewItems = () =>
        router.reload({
            onSuccess: () => {
                setIsRefreshing(false);
                window.scrollTo({ top: 0 });
                document.getElementById('main-content')?.focus();
            },
        });

    return (
        <>
            <Head title={title} />
            <div
                className={cn(
                    'mx-auto flex w-full flex-1 flex-col',
                    layout === 'cards' ? 'max-w-page' : 'max-w-feed',
                )}
            >
                {feed && <FeedSummary key={feed.id} feed={feed} />}

                {followsFeeds && (
                    <div className="flex flex-wrap items-center gap-2 px-4 pt-4 md:px-6">
                        <nav aria-label="Filter" className="flex gap-1">
                            {filters.map(({ value, label }) => (
                                <Button
                                    key={value}
                                    variant="ghost"
                                    size="sm"
                                    asChild
                                    className="aria-[current=true]:bg-selected aria-[current=true]:text-selected-foreground"
                                >
                                    <Link
                                        href={
                                            value === 'unread'
                                                ? `${path}?filter=unread`
                                                : path
                                        }
                                        preserveScroll
                                        aria-current={
                                            filter === value
                                                ? 'true'
                                                : undefined
                                        }
                                    >
                                        {label}
                                    </Link>
                                </Button>
                            ))}
                        </nav>
                        <p
                            role="status"
                            className="text-sm text-muted-foreground"
                        >
                            {unreadCount.toLocaleString('en')} unread
                        </p>
                        {/* The summary of a single feed already shows this. */}
                        {scope.type !== 'feed' && lastUpdatedAt && (
                            <p className="text-sm text-muted-foreground">
                                Last updated{' '}
                                <RelativeTime date={lastUpdatedAt} />
                            </p>
                        )}
                        <div className="ml-auto flex flex-wrap gap-2">
                            <LayoutSwitch />
                            {scope.type !== 'feed' && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        router.post(
                                            refreshAll.url(),
                                            {},
                                            {
                                                preserveScroll: true,
                                                only: ['isFetching'],
                                                onSuccess: () =>
                                                    setIsRefreshing(true),
                                            },
                                        )
                                    }
                                >
                                    <RefreshCw aria-hidden="true" />
                                    <span className="max-sm:sr-only">
                                        Refresh
                                    </span>
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                aria-disabled={unreadCount === 0}
                                onClick={() =>
                                    unreadCount > 0 &&
                                    markAllAsRead(scope, latestItemId)
                                }
                                className="aria-disabled:opacity-50"
                            >
                                <CheckCheck aria-hidden="true" />
                                Mark all read
                            </Button>
                        </div>
                    </div>
                )}

                <div
                    role="status"
                    className="sticky top-2 z-20 flex justify-center"
                >
                    {newItemCount > 0 && !isEmpty && (
                        <Button
                            size="sm"
                            onClick={showNewItems}
                            className="mt-3 rounded-full shadow-md"
                        >
                            <ArrowUp aria-hidden="true" />
                            {newItemCount === 1
                                ? 'Show 1 new article'
                                : `Show ${newItemCount} new articles`}
                        </Button>
                    )}
                </div>

                {isEmpty ? (
                    <ItemsEmptyState
                        followsFeeds={followsFeeds}
                        isFetching={isFetching}
                        filter={filter}
                        path={path}
                    />
                ) : (
                    <FeedItemList
                        items={items.data}
                        layout={layout}
                        query={{
                            list: scope.type,
                            id: scope.id ?? undefined,
                            filter: filter === 'unread' ? filter : undefined,
                        }}
                    />
                )}
            </div>
        </>
    );
}

function ItemsEmptyState({
    followsFeeds,
    isFetching,
    filter,
    path,
}: Pick<ItemsPageProps, 'followsFeeds' | 'isFetching' | 'filter'> & {
    path: string;
}) {
    if (!followsFeeds) {
        return (
            <EmptyState
                icon={Rss}
                title="No feeds here yet"
                description="Choose from our suggestions, or add a website you like. Its articles will appear here, newest first."
            >
                <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild>
                        <Link href={discover()}>Browse suggestions</Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href={create()}>Add feed</Link>
                    </Button>
                </div>
            </EmptyState>
        );
    }

    if (isFetching) {
        return (
            <EmptyState
                icon={RefreshCw}
                title="Getting your articles"
                description="Your feeds are being checked for the first time. Articles will appear here by themselves."
            />
        );
    }

    if (filter === 'unread') {
        return (
            <EmptyState
                icon={CheckCheck}
                title="You’re all caught up"
                description="There are no unread articles here."
            >
                <Button variant="outline" asChild>
                    <Link href={path}>Show all articles</Link>
                </Button>
            </EmptyState>
        );
    }

    return (
        <EmptyState
            icon={Rss}
            title="No articles yet"
            description="These feeds have not published anything we could show."
        />
    );
}

Items.layout = (props: ItemsPageProps) => ({ title: props.title });
