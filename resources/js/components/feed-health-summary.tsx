import { FeedHealth } from '@/components/feed-health';
import type { FeedDetails, FeedHealth as FeedHealthValue } from '@/types';

const order: FeedHealthValue[] = [
    'dead',
    'error',
    'healthy',
    'quiet',
    'pending',
];

export function FeedHealthSummary({ feeds }: { feeds: FeedDetails[] }) {
    return (
        <ul
            role="list"
            aria-label="Feed health"
            className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
        >
            {order.map((health) => {
                const count = feeds.filter(
                    (feed) => feed.health === health,
                ).length;

                return (
                    count > 0 && (
                        <li key={health} className="flex items-center gap-1.5">
                            <span className="font-semibold tabular-nums">
                                {count}
                            </span>
                            <FeedHealth health={health} />
                        </li>
                    )
                );
            })}
        </ul>
    );
}
