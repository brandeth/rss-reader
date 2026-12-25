import { Rss } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export function FeedIcon({
    url,
    className,
}: {
    url: string;
    className?: string;
}) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);

    if (failedUrl === url) {
        return (
            <Rss
                aria-hidden="true"
                className={cn(
                    'size-4 shrink-0 text-muted-foreground',
                    className,
                )}
            />
        );
    }

    return (
        <img
            src={url}
            alt=""
            width={16}
            height={16}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(url)}
            className={cn('size-4 shrink-0 rounded-sm', className)}
        />
    );
}
