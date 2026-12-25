import { formatTimeUntil } from '@/lib/dates';
import type { FeedDetails } from '@/types';

/**
 * Explain why a feed does not update, and what happens next.
 */
export function FeedProblem({ feed }: { feed: FeedDetails }) {
    if (!feed.problem) {
        return null;
    }

    return (
        <p className="max-w-content text-sm">
            {feed.problem}{' '}
            <span className="text-muted-foreground" suppressHydrationWarning>
                {feed.health === 'dead'
                    ? 'It has not worked for a while, so it is only checked once a week. The feed may have moved to a new address.'
                    : `This may be temporary. Next automatic check ${feed.nextCheckAt ? formatTimeUntil(feed.nextCheckAt) : 'soon'}.`}
            </span>
        </p>
    );
}
