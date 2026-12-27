import { usePage } from '@inertiajs/react';
import { formatTimeUntil } from '@/lib/dates';
import type { FeedDetails } from '@/types';

/**
 * Explain why a feed does not update, and what happens next.
 */
export function FeedProblem({ feed }: { feed: FeedDetails }) {
    const isManual = usePage().props.auth.user.refresh_interval === 0;

    if (!feed.problem) {
        return null;
    }

    return (
        <p className="max-w-content text-sm">
            {feed.problem}{' '}
            <span className="text-muted-foreground" suppressHydrationWarning>
                {describeNextCheck(feed, isManual)}
            </span>
        </p>
    );
}

function describeNextCheck(feed: FeedDetails, isManual: boolean): string {
    if (feed.health === 'dead') {
        return isManual
            ? 'It has not worked for a while. The feed may have moved to a new address.'
            : 'It has not worked for a while, so it is only checked once a week. The feed may have moved to a new address.';
    }

    if (isManual) {
        return 'This may be temporary. You turned off automatic checks, so check it again later.';
    }

    return `This may be temporary. Next automatic check ${feed.nextCheckAt ? formatTimeUntil(feed.nextCheckAt) : 'soon'}.`;
}
