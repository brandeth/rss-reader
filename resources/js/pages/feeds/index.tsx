import { Head, Link, router } from '@inertiajs/react';
import { Download, Pencil, Plus, RefreshCw, Rss, Upload } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import { FeedHealth } from '@/components/feed-health';
import { FeedHealthSummary } from '@/components/feed-health-summary';
import { FeedIcon } from '@/components/feed-icon';
import { FeedProblem } from '@/components/feed-problem';
import { ManageCategories } from '@/components/manage-categories';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import { feedExport } from '@/routes';
import { create as importFeeds } from '@/routes/feed-import';
import { create, destroy, edit, refresh, show } from '@/routes/subscriptions';
import type { CategoryOption, FeedDetails } from '@/types';

function FeedRow({ feed, category }: { feed: FeedDetails; category: string }) {
    const [isChecking, setIsChecking] = useState(false);

    const check = () =>
        router.post(
            refresh.url(feed.id),
            {},
            {
                preserveScroll: true,
                onStart: () => setIsChecking(true),
                onFinish: () => setIsChecking(false),
            },
        );

    return (
        <li className="flex flex-wrap items-center gap-x-1 py-3 pr-1 pl-4">
            <div className="min-w-0 flex-1 basis-60 space-y-1">
                <div className="flex items-center gap-2">
                    <FeedIcon url={feed.iconUrl} />
                    <h3 className="min-w-0 truncate text-base font-medium">
                        <Link href={show(feed.id)} className="hover:underline">
                            {feed.title}
                        </Link>
                    </h3>
                </div>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <FeedHealth health={feed.health} />
                    <span>{category}</span>
                    {feed.lastUpdatedAt && (
                        <span>
                            Updated <RelativeTime date={feed.lastUpdatedAt} />
                        </span>
                    )}
                </p>
                <FeedProblem feed={feed} />
            </div>
            <div className="flex gap-1">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Check ${feed.title} now`}
                    aria-disabled={isChecking}
                    onClick={() => !isChecking && check()}
                >
                    <RefreshCw
                        aria-hidden="true"
                        className={isChecking ? 'animate-spin' : undefined}
                    />
                </Button>
                <Button variant="ghost" size="icon" asChild>
                    <Link
                        href={edit(feed.id)}
                        aria-label={`Edit ${feed.title}`}
                    >
                        <Pencil aria-hidden="true" />
                    </Link>
                </Button>
                <ConfirmDelete
                    label={`Unfollow ${feed.title}`}
                    title={`Unfollow “${feed.title}”?`}
                    description={describeUnfollow(feed.savedCount)}
                    confirmLabel="Unfollow"
                    url={destroy.url(feed.id)}
                />
            </div>
        </li>
    );
}

function describeUnfollow(savedCount: number): string {
    if (savedCount === 0) {
        return 'Its articles disappear from your lists, and which ones you read is forgotten.';
    }

    return savedCount === 1
        ? 'Its articles disappear from your lists, including 1 you saved. Which ones you read is forgotten.'
        : `Its articles disappear from your lists, including ${savedCount} you saved. Which ones you read is forgotten.`;
}

export default function ManageFeeds({
    feeds,
    categories,
}: {
    feeds: FeedDetails[];
    categories: CategoryOption[];
}) {
    const categoryNames = new Map(
        categories.map((category) => [category.id, category.name]),
    );

    return (
        <>
            <Head title="Manage feeds" />
            <div className="mx-auto w-full max-w-feed space-y-10 p-4 md:p-6">
                <section aria-labelledby="feeds-heading" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                        <h2
                            id="feeds-heading"
                            className="text-lg font-semibold"
                        >
                            Your feeds{' '}
                            <span className="font-normal text-muted-foreground">
                                ({feeds.length})
                            </span>
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            {feeds.length > 0 && (
                                <Button variant="ghost" asChild>
                                    <a href={feedExport.url()} download>
                                        <Download aria-hidden="true" />
                                        Export
                                    </a>
                                </Button>
                            )}
                            <Button variant="outline" asChild>
                                <Link href={importFeeds()}>
                                    <Upload aria-hidden="true" />
                                    Import
                                </Link>
                            </Button>
                            <Button asChild>
                                <Link href={create()}>
                                    <Plus aria-hidden="true" />
                                    Add feed
                                </Link>
                            </Button>
                        </div>
                    </div>
                    {feeds.length > 0 && <FeedHealthSummary feeds={feeds} />}
                    {feeds.length > 0 ? (
                        <ul role="list" className="divide-y rounded-lg border">
                            {feeds.map((feed) => (
                                <FeedRow
                                    key={feed.id}
                                    feed={feed}
                                    category={
                                        categoryNames.get(
                                            feed.categoryId ?? 0,
                                        ) ?? 'Uncategorized'
                                    }
                                />
                            ))}
                        </ul>
                    ) : (
                        <EmptyState
                            icon={Rss}
                            title="You don’t follow any feeds yet"
                            description="Add a website you like to read, and we’ll keep track of its new articles."
                        />
                    )}
                </section>
                <ManageCategories categories={categories} />
            </div>
        </>
    );
}

ManageFeeds.layout = { title: 'Manage feeds' };
