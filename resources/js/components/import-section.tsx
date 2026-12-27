import { useId } from 'react';
import { Badge } from '@/components/ui/badge';
import type { InvalidFeed } from '@/types';

/**
 * A list of feeds from an imported file. It is left out when there are none.
 */
export function ImportSection({
    title,
    description,
    feeds,
}: {
    title: string;
    description?: string;
    feeds: (Omit<InvalidFeed, 'problem'> & {
        problem: string | null;
        /** How often the feed is in the file. */
        copies?: number;
    })[];
}) {
    const id = useId();

    if (feeds.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby={id} className="space-y-3">
            <div>
                <h3 id={id} className="text-base font-semibold break-words">
                    {title}{' '}
                    <span className="font-normal text-muted-foreground">
                        ({feeds.length})
                    </span>
                </h3>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            <ul role="list" className="divide-y rounded-lg border">
                {feeds.map((feed) => (
                    <li key={feed.url} className="space-y-1 px-4 py-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="min-w-0 text-base font-medium break-words">
                                {feed.title ?? 'Unnamed feed'}
                            </span>
                            {(feed.copies ?? 1) > 1 && (
                                <Badge variant="outline">
                                    Listed {feed.copies} times
                                </Badge>
                            )}
                        </div>
                        {feed.url && (
                            <p className="text-sm break-all text-muted-foreground">
                                {feed.url}
                            </p>
                        )}
                        {feed.problem && (
                            <p className="max-w-content text-sm">
                                {feed.problem}
                            </p>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}
