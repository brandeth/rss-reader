import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { FeedTile } from '@/components/feed-tile';
import { addressHost } from '@/lib/address';
import { cn } from '@/lib/utils';
import { show } from '@/routes/subscriptions';
import type { SuggestedFeed } from '@/types';

export function FeedIntro({
    feed,
    hint,
    className,
}: {
    feed: SuggestedFeed;
    /** Shown after the name of a feed that is not followed. */
    hint?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('flex flex-1 gap-4 pb-4', className)}>
            <FeedTile
                key={feed.iconUrl}
                title={feed.title}
                url={feed.iconUrl}
            />
            <div className="min-w-0 space-y-0.5">
                <h3 className="text-base font-semibold break-words">
                    {feed.subscriptionId === null ? (
                        <>
                            {feed.title}
                            {hint}
                        </>
                    ) : (
                        <Link
                            href={show(feed.subscriptionId)}
                            className="relative z-10 hover:underline"
                        >
                            {feed.title}
                        </Link>
                    )}
                </h3>
                <p className="line-clamp-3 text-sm text-muted-foreground">
                    {feed.description}
                </p>
            </div>
        </div>
    );
}

export function SiteLink({ url }: { url: string }) {
    return (
        <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 rounded-sm text-sm text-primary hover:underline pointer-coarse:min-h-11"
        >
            <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{addressHost(url) ?? url}</span>
            <span className="sr-only"> (opens in new tab)</span>
        </a>
    );
}
