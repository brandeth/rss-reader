import { Link, router } from '@inertiajs/react';
import { ExternalLink, Pencil, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { FeedHealth } from '@/components/feed-health';
import { FeedProblem } from '@/components/feed-problem';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import {
    DropdownMenuItem,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { edit, refresh } from '@/routes/subscriptions';
import type { FeedDetails } from '@/types';

/**
 * What someone should know about a feed. Phones have its actions in the menu of the list, except for trying a feed with a problem again.
 */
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
        <section aria-label="About this feed" className="border-b">
            <div className="@container mx-auto max-w-page px-4 py-3 md:px-6 md:py-4">
                <div className="flex flex-col gap-2 md:gap-3 @3xl:flex-row @3xl:items-start @3xl:justify-between @3xl:gap-8">
                    <div className="min-w-0 space-y-2">
                        {feed.description && (
                            <p className="line-clamp-2 max-w-content text-sm text-muted-foreground md:line-clamp-3">
                                {feed.description}
                            </p>
                        )}
                        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                            <FeedHealth health={feed.health} />
                            {feed.lastUpdatedAt && (
                                <span>
                                    Last updated{' '}
                                    <RelativeTime date={feed.lastUpdatedAt} />
                                </span>
                            )}
                        </p>
                        <FeedProblem feed={feed} />
                    </div>
                    <div
                        className={cn(
                            'flex shrink-0 flex-wrap gap-2',
                            !feed.problem && 'max-md:hidden',
                        )}
                    >
                        <Button
                            variant="outline"
                            size="sm"
                            aria-disabled={isChecking}
                            onClick={() => !isChecking && check()}
                        >
                            <RefreshCw
                                aria-hidden="true"
                                className={
                                    isChecking ? 'animate-spin' : undefined
                                }
                            />
                            {isChecking
                                ? 'Checking…'
                                : feed.problem
                                  ? 'Try again'
                                  : 'Check now'}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="max-md:hidden"
                            asChild
                        >
                            <Link href={edit(feed.id)}>
                                <Pencil aria-hidden="true" />
                                Edit feed
                            </Link>
                        </Button>
                        {feed.siteUrl && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="max-md:hidden"
                                asChild
                            >
                                <a
                                    href={feed.siteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <ExternalLink aria-hidden="true" />
                                    Visit website
                                    <span className="sr-only">
                                        {' '}
                                        (opens in new tab)
                                    </span>
                                </a>
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

/**
 * The actions of a feed for the menu of its list on phones.
 */
export function FeedMenuItems({ feed }: { feed: FeedDetails }) {
    return (
        <div className="md:hidden">
            <DropdownMenuSeparator />
            {!feed.problem && (
                <DropdownMenuItem
                    onSelect={() =>
                        router.post(
                            refresh.url(feed.id),
                            {},
                            { preserveScroll: true },
                        )
                    }
                >
                    <RefreshCw aria-hidden="true" />
                    Check now
                </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
                <Link href={edit(feed.id)}>
                    <Pencil aria-hidden="true" />
                    Edit feed
                </Link>
            </DropdownMenuItem>
            {feed.siteUrl && (
                <DropdownMenuItem asChild>
                    <a
                        href={feed.siteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <ExternalLink aria-hidden="true" />
                        Visit website
                        <span className="sr-only"> (opens in new tab)</span>
                    </a>
                </DropdownMenuItem>
            )}
        </div>
    );
}
