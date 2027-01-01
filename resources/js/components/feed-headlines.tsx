import { useHttp } from '@inertiajs/react';
import { Eye } from 'lucide-react';
import type { ReactNode } from 'react';
import { SiteLink } from '@/components/feed-intro';
import { FeedTile } from '@/components/feed-tile';
import InputError from '@/components/input-error';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { preview } from '@/routes/discover';
import type { Headline, SuggestedFeed } from '@/types';

/** The number of headlines the server sends at most. */
const SIZE = 5;

/**
 * A button that shows the latest headlines of a feed in a window, before someone follows it.
 * On small screens it covers the whole row of the feed, which must be positioned.
 */
export function FeedHeadlines({
    feed,
    children,
}: {
    feed: SuggestedFeed;
    /** The button to follow the feed. */
    children: ReactNode;
}) {
    const request = useHttp<{ url: string }, { headlines: Headline[] }>({
        url: feed.url,
    });
    const headlines = request.response?.headlines;

    const load = () => {
        if (headlines || request.processing) {
            return;
        }

        request
            .get(preview.url(), {
                onHttpException: ({ status }) =>
                    request.setError(
                        'url',
                        status === 429
                            ? 'You opened many previews in a short time. Wait a minute, then try again.'
                            : 'Something went wrong. Reload the page and try again.',
                    ),
                onNetworkError: () =>
                    request.setError(
                        'url',
                        'Cove could not be reached. Check your connection and try again.',
                    ),
            })
            // The callbacks above explain every problem.
            .catch(() => {});
    };

    return (
        <Dialog onOpenChange={(isOpen) => isOpen && load()}>
            <DialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary max-md:absolute max-md:inset-0 max-md:h-auto! max-md:rounded-none max-md:hover:bg-accent/40 max-md:focus-visible:ring-inset md:-ml-2.5"
                >
                    <Eye aria-hidden="true" className="max-md:hidden" />
                    <span className="max-md:sr-only">Preview</span>
                    <span className="sr-only"> {feed.title}</span>
                </Button>
            </DialogTrigger>
            <DialogContent
                // Start at the top instead of at the first button, which follows the feed.
                onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    (event.currentTarget as HTMLElement).focus();
                }}
                className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 outline-none!"
            >
                <div className="flex gap-4 p-5 pr-12">
                    <FeedTile title={feed.title} url={feed.iconUrl} />
                    <div className="min-w-0 space-y-1">
                        <DialogTitle className="font-display text-xl leading-tight font-normal break-words">
                            {feed.title}
                        </DialogTitle>
                        <DialogDescription>
                            {feed.description}
                        </DialogDescription>
                    </div>
                </div>
                <section
                    aria-label="Latest headlines"
                    aria-busy={request.processing}
                    className="border-t px-5 py-4"
                >
                    <h3
                        aria-hidden="true"
                        className="pb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                    >
                        Latest headlines
                    </h3>
                    <p role="status" className="sr-only">
                        {request.processing
                            ? 'Loading headlines'
                            : headlines && 'Headlines loaded'}
                    </p>
                    {request.processing ? (
                        <HeadlinesLoading />
                    ) : request.errors.url ? (
                        <div className="space-y-3 py-3">
                            <InputError
                                role="alert"
                                message={request.errors.url}
                            />
                            <Button variant="outline" size="sm" onClick={load}>
                                Try again
                            </Button>
                        </div>
                    ) : !headlines ? null : headlines.length === 0 ? (
                        <p className="py-3 text-sm text-muted-foreground">
                            This feed has no articles yet.
                        </p>
                    ) : (
                        <ul role="list" className="divide-y">
                            {headlines.map((headline, index) => (
                                <li key={index} className="space-y-1 py-2.5">
                                    <HeadlineTitle headline={headline} />
                                    {headline.date && (
                                        <p className="text-sm text-muted-foreground">
                                            <RelativeTime
                                                date={headline.date}
                                            />
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
                <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t bg-background px-5 py-3">
                    <SiteLink url={feed.siteUrl} />
                    {children}
                </div>
            </DialogContent>
        </Dialog>
    );
}

function HeadlineTitle({ headline }: { headline: Headline }) {
    return (
        <p className="text-sm font-semibold break-words">
            {headline.url ? (
                <a
                    href={headline.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm hover:underline"
                >
                    {headline.title}
                    <span className="sr-only"> (opens in new tab)</span>
                </a>
            ) : (
                headline.title
            )}
        </p>
    );
}

/** As high as the headlines, so that the window hardly changes when they arrive. */
function HeadlinesLoading() {
    return (
        <div aria-hidden="true" className="divide-y">
            {Array.from({ length: SIZE }, (_, index) => (
                <div key={index} className="space-y-1 py-2.5">
                    <div className="flex h-5 items-center">
                        <Skeleton
                            className={
                                index % 2 ? 'h-3.5 w-3/5' : 'h-3.5 w-4/5'
                            }
                        />
                    </div>
                    <div className="flex h-5 items-center">
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
            ))}
        </div>
    );
}
