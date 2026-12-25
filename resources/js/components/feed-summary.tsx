import { Link, router } from '@inertiajs/react';
import { ExternalLink, Pencil, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { FeedHealth } from '@/components/feed-health';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import { edit, refresh } from '@/routes/subscriptions';
import type { FeedDetails } from '@/types';

export function FeedSummary({ feed }: { feed: FeedDetails }) {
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
        <section
            aria-label="About this feed"
            className="space-y-3 border-b px-4 py-4 md:px-6"
        >
            {feed.description && (
                <p className="line-clamp-3 max-w-content text-sm text-muted-foreground">
                    {feed.description}
                </p>
            )}
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <FeedHealth health={feed.health} />
                {feed.lastUpdatedAt && (
                    <span>
                        Last updated <RelativeTime date={feed.lastUpdatedAt} />
                    </span>
                )}
            </p>
            {feed.problem && (
                <p className="max-w-content text-sm">{feed.problem}</p>
            )}
            <div className="flex flex-wrap gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    aria-disabled={isChecking}
                    onClick={() => !isChecking && check()}
                >
                    <RefreshCw
                        aria-hidden="true"
                        className={isChecking ? 'animate-spin' : undefined}
                    />
                    {isChecking
                        ? 'Checking…'
                        : feed.problem
                          ? 'Try again'
                          : 'Check now'}
                </Button>
                <Button variant="outline" size="sm" asChild>
                    <Link href={edit(feed.id)}>
                        <Pencil aria-hidden="true" />
                        Edit feed
                    </Link>
                </Button>
                {feed.siteUrl && (
                    <Button variant="ghost" size="sm" asChild>
                        <a
                            href={feed.siteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <ExternalLink aria-hidden="true" />
                            Visit website
                            <span className="sr-only"> (opens in new tab)</span>
                        </a>
                    </Button>
                )}
            </div>
        </section>
    );
}
