import { Link } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import { FeedTile } from '@/components/feed-tile';
import { addressHost } from '@/lib/address';
import { show } from '@/routes/subscriptions';
import type { SuggestedFeed } from '@/types';

export function FeedIntro({ feed }: { feed: SuggestedFeed }) {
    return (
        <div className="flex flex-1 gap-4 pb-4">
            <FeedTile
                key={feed.iconUrl}
                title={feed.title}
                url={feed.iconUrl}
            />
            <div className="min-w-0 space-y-0.5">
                <h3 className="text-base font-semibold break-words">
                    {feed.subscriptionId === null ? (
                        feed.title
                    ) : (
                        <Link
                            href={show(feed.subscriptionId)}
                            className="hover:underline"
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
