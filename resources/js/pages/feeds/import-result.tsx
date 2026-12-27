import { Head, Link, usePoll } from '@inertiajs/react';
import { useEffect } from 'react';
import { FeedHealth } from '@/components/feed-health';
import { FeedIcon } from '@/components/feed-icon';
import { FeedProblem } from '@/components/feed-problem';
import { ImportSection } from '@/components/import-section';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { countFeeds } from '@/lib/feeds';
import { dashboard } from '@/routes';
import { index, show } from '@/routes/subscriptions';
import type { FeedDetails, InvalidFeed } from '@/types';

const POLL_INTERVAL_MS = 3000;

/** Feeds with a problem come first, because those need attention. */
const order: Record<FeedDetails['health'], number> = {
    dead: 0,
    error: 0,
    pending: 1,
    healthy: 2,
    quiet: 2,
};

export default function ImportResult({
    feeds,
    skipped,
    invalid,
}: {
    feeds: FeedDetails[];
    skipped: number;
    invalid: InvalidFeed[];
}) {
    const pending = feeds.filter((feed) => feed.health === 'pending').length;
    const failed = feeds.filter((feed) => order[feed.health] === 0).length;
    const isChecking = pending > 0;
    const { start, stop } = usePoll(
        POLL_INTERVAL_MS,
        { only: ['feeds', 'sidebar'] },
        { autoStart: false },
    );

    useEffect(() => {
        if (isChecking) {
            start();
        }

        return stop;
        // The functions are new on every render, but they always control the same poll.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isChecking]);

    const counts = [
        { label: 'added', count: feeds.length },
        { label: 'skipped as duplicates', count: skipped },
        { label: 'can’t be added', count: invalid.length },
    ];

    return (
        <>
            <Head title="Import finished" />
            <div className="mx-auto w-full max-w-feed space-y-8 p-4 md:p-6">
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold">
                        {countFeeds(feeds.length)} added
                    </h2>
                    <ul
                        role="list"
                        aria-label="Import summary"
                        className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
                    >
                        {counts.map(({ label, count }) => (
                            <li key={label}>
                                <span className="font-semibold tabular-nums">
                                    {count}
                                </span>{' '}
                                {label}
                            </li>
                        ))}
                    </ul>
                    <p
                        role="status"
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                        {isChecking ? (
                            <>
                                <Spinner aria-hidden="true" />
                                Looking for articles. You can leave this page.
                            </>
                        ) : failed > 0 ? (
                            `All feeds are checked. ${countFeeds(failed)} could not be read.`
                        ) : (
                            'All feeds are checked, and they all work.'
                        )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild>
                            <Link href={dashboard()}>Start reading</Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href={index()}>Manage feeds</Link>
                        </Button>
                    </div>
                </div>
                {feeds.length > 0 && (
                    <section aria-labelledby="added" className="space-y-3">
                        <h3 id="added" className="text-base font-semibold">
                            Added
                        </h3>
                        <ul role="list" className="divide-y rounded-lg border">
                            {feeds
                                .toSorted(
                                    (a, b) => order[a.health] - order[b.health],
                                )
                                .map((feed) => (
                                    <li
                                        key={feed.id}
                                        className="space-y-1 px-4 py-3"
                                    >
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                            <FeedIcon url={feed.iconUrl} />
                                            <Link
                                                href={show(feed.id)}
                                                className="min-w-0 flex-1 text-base font-medium break-words hover:underline"
                                            >
                                                {feed.title}
                                            </Link>
                                            <span className="text-sm">
                                                <FeedHealth
                                                    health={feed.health}
                                                />
                                            </span>
                                        </div>
                                        <FeedProblem feed={feed} />
                                    </li>
                                ))}
                        </ul>
                    </section>
                )}
                <ImportSection
                    title="Can’t be added"
                    description="Correct the address in your other reader, or add the feed by hand."
                    feeds={invalid}
                />
            </div>
        </>
    );
}

ImportResult.layout = { title: 'Import finished' };
