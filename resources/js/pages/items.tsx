import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowUp, CheckCheck, RefreshCw, Rss } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FeedIcon } from '@/components/feed-icon';
import { FeedItemList } from '@/components/feed-item-list';
import { FeedMenuItems, FeedSummary } from '@/components/feed-summary';
import { FeedTile } from '@/components/feed-tile';
import { ListActions } from '@/components/list-actions';
import { PageBar, PageTabs } from '@/components/page-bar';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import { useNewItems } from '@/hooks/use-new-items';
import { markAllAsRead } from '@/lib/read-state';
import { discover } from '@/routes';
import { create, refreshAll } from '@/routes/subscriptions';
import type { ItemsPageProps } from '@/types';

const EXPECT_ITEMS_FOR_MS = 45_000;

export default function Items({
    title,
    scope,
    filter,
    followsFeeds,
    isFetching,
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

    const refresh = () =>
        router.post(
            refreshAll.url(),
            {},
            {
                preserveScroll: true,
                only: ['isFetching'],
                onSuccess: () => setIsRefreshing(true),
            },
        );

    return (
        <>
            <Head title={title} />
            {feed && <FeedSummary key={feed.id} feed={feed} />}
            {followsFeeds && (
                <PageBar
                    key={path}
                    title={title}
                    icon={
                        feed && (
                            <FeedIcon
                                url={feed.iconUrl}
                                className="max-md:hidden"
                            />
                        )
                    }
                    count={unreadCount}
                >
                    <PageTabs
                        label="Filter"
                        tabs={[
                            {
                                label: 'All',
                                href: path,
                                isCurrent: filter === 'all',
                            },
                            {
                                label: 'Unread',
                                href: `${path}?filter=unread`,
                                isCurrent: filter === 'unread',
                            },
                        ]}
                    />
                    <ListActions
                        onRefresh={scope.type === 'feed' ? undefined : refresh}
                        onMarkAllRead={() => markAllAsRead(scope, latestItemId)}
                        hasUnread={unreadCount > 0}
                    >
                        {feed && <FeedMenuItems feed={feed} />}
                    </ListActions>
                </PageBar>
            )}
            <div className="mx-auto flex w-full max-w-page flex-1 flex-col">
                <div
                    role="status"
                    className="sticky top-18 z-10 flex justify-center"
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

function UnreadSummary({
    scope,
    unreadCount,
    lastUpdatedAt,
}: Pick<ItemsPageProps, 'scope' | 'unreadCount' | 'lastUpdatedAt'>) {
    return (
        <div className="flex flex-wrap gap-x-2">
            <p role="status">{unreadCount.toLocaleString('en')} unread</p>
            {/* The summary of a single feed already shows this. */}
            {scope.type !== 'feed' && lastUpdatedAt && (
                <>
                    <span aria-hidden="true">·</span>
                    <p>
                        Updated <RelativeTime date={lastUpdatedAt} />
                    </p>
                </>
            )}
        </div>
    );
}

Items.layout = (props: ItemsPageProps) => ({
    title: props.title,
    icon: props.feed && (
        <FeedTile
            key={props.feed.iconUrl}
            title={props.title}
            url={props.feed.iconUrl}
            className="size-10"
        />
    ),
    hasBanner: props.scope.type === 'all',
    summary: props.followsFeeds && <UnreadSummary {...props} />,
});
