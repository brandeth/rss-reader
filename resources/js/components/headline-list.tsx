import { RelativeTime } from '@/components/relative-time';
import type { Headline } from '@/types';

export function HeadlineList({ headlines }: { headlines: Headline[] }) {
    if (headlines.length === 0) {
        return (
            <p className="py-3 text-sm text-muted-foreground">
                This feed has no articles yet.
            </p>
        );
    }

    return (
        <ul role="list" className="divide-y">
            {headlines.map((headline, index) => (
                <li key={index} className="space-y-1 py-2.5">
                    <HeadlineTitle headline={headline} />
                    {headline.date && (
                        <p className="text-sm text-muted-foreground">
                            <RelativeTime date={headline.date} />
                        </p>
                    )}
                </li>
            ))}
        </ul>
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
