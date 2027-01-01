import { Link } from '@inertiajs/react';
import { Bookmark, BookOpen, Circle, CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { FeedIcon } from '@/components/feed-icon';
import { Highlight } from '@/components/highlight';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { startNearMatch } from '@/lib/highlight';
import { openInReader, setItemRead } from '@/lib/read-state';
import { setItemSaved } from '@/lib/saved-state';
import { cn } from '@/lib/utils';
import { show } from '@/routes/items';
import type { FeedItem, ListQuery } from '@/types';

export function UnreadDot({
    item,
    className,
}: {
    item: FeedItem;
    className?: string;
}) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'size-2 shrink-0 rounded-full',
                item.isRead
                    ? 'bg-transparent'
                    : 'bg-unread forced-color-adjust-none forced-colors:bg-[CanvasText]',
                className,
            )}
        />
    );
}

export function ItemTime({ item }: { item: FeedItem }) {
    return (
        <span className="shrink-0">
            {!item.hasDate && 'Found '}
            <RelativeTime date={item.date} />
        </span>
    );
}

export function ItemMeta({
    item,
    showSource = true,
    category,
    note,
    className,
}: {
    item: FeedItem;
    showSource?: boolean;
    category?: string | null;
    note?: string;
    className?: string;
}) {
    return (
        <p
            className={cn(
                'flex min-w-0 flex-wrap items-center gap-x-2 text-sm text-muted-foreground sm:flex-nowrap',
                className,
            )}
        >
            <span className="flex max-w-full min-w-0 items-center gap-x-2">
                {showSource && (
                    <>
                        <FeedIcon url={item.source.iconUrl} />
                        <span className="truncate">{item.source.title}</span>
                        <span aria-hidden="true">·</span>
                    </>
                )}
                <ItemTime item={item} />
                {category && (
                    <>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-[99] truncate">{category}</span>
                    </>
                )}
            </span>
            {note && (
                <>
                    <span aria-hidden="true" className="hidden sm:inline">
                        ·
                    </span>
                    <span className="basis-full sm:shrink-0 sm:basis-auto">
                        {note}
                    </span>
                </>
            )}
        </p>
    );
}

/**
 * The title links to the original article. The link covers the whole item, which must be positioned.
 */
export function ItemTitle({
    item,
    search,
    className,
}: {
    item: FeedItem;
    /** The words to highlight. */
    search?: string;
    className?: string;
}) {
    const markAsRead = () => setItemRead(item, true);

    return (
        <h3
            className={cn(
                'text-base break-words',
                item.isRead
                    ? 'font-normal text-muted-foreground'
                    : 'font-semibold',
                className,
            )}
        >
            {!item.isRead && <span className="sr-only">Unread: </span>}
            {item.url ? (
                <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={markAsRead}
                    onAuxClick={(event) => event.button === 1 && markAsRead()}
                    data-item-link={item.id}
                    className="group-hover:underline after:absolute after:inset-0"
                >
                    <Highlight text={item.title} search={search} />
                    <span className="sr-only"> (opens in new tab)</span>
                </a>
            ) : (
                <Highlight text={item.title} search={search} />
            )}
        </h3>
    );
}

export function ItemSummary({
    text,
    search = '',
    className,
}: {
    text: string;
    search?: string;
    className?: string;
}) {
    return (
        <p
            className={cn(
                'text-sm break-words text-muted-foreground',
                className,
            )}
        >
            <Highlight text={startNearMatch(text, search)} search={search} />
        </p>
    );
}

export function ReadHere({
    item,
    query,
    isIcon = false,
}: {
    item: FeedItem;
    query: ListQuery;
    isIcon?: boolean;
}) {
    if (!item.hasContent) {
        return null;
    }

    const link = (
        <Link
            href={show(item.id, { query })}
            data-read-link={item.id}
            onClick={() => openInReader(item)}
        >
            <BookOpen aria-hidden="true" />
            {isIcon ? (
                <span className="sr-only">Read here: {item.title}</span>
            ) : (
                <>
                    Read here
                    <span className="sr-only">: {item.title}</span>
                </>
            )}
        </Link>
    );

    if (!isIcon) {
        return (
            <Button
                variant="link"
                size="sm"
                asChild
                className="relative z-10 h-6 px-0 has-[>svg]:px-0"
            >
                {link}
            </Button>
        );
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    asChild
                    className="relative z-10 shrink-0 text-muted-foreground"
                >
                    {link}
                </Button>
            </TooltipTrigger>
            <TooltipContent>Read here</TooltipContent>
        </Tooltip>
    );
}

export function ReadToggle({
    item,
    className,
}: {
    item: FeedItem;
    className?: string;
}) {
    const label = item.isRead ? 'Mark as unread' : 'Mark as read';

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${label}: ${item.title}`}
                    onClick={() => setItemRead(item, !item.isRead)}
                    className={cn(
                        'relative z-10 shrink-0 text-muted-foreground',
                        className,
                    )}
                >
                    {item.isRead ? (
                        <Circle aria-hidden="true" />
                    ) : (
                        <CircleCheck aria-hidden="true" />
                    )}
                </Button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

export function SaveToggle({
    item,
    className,
}: {
    item: FeedItem;
    className?: string;
}) {
    const label = item.isSaved ? 'Remove from saved' : 'Save for later';

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${label}: ${item.title}`}
                    onClick={() => setItemSaved(item, !item.isSaved)}
                    className={cn(
                        'relative z-10 shrink-0',
                        item.isSaved ? 'text-primary' : 'text-muted-foreground',
                        className,
                    )}
                >
                    <Bookmark
                        aria-hidden="true"
                        className={item.isSaved ? 'fill-current' : undefined}
                    />
                </Button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

/**
 * Pictures only decorate the title. One that does not load is left out.
 */
export function ItemImage({
    url,
    className,
}: {
    url: string;
    className?: string;
}) {
    const [hasFailed, setHasFailed] = useState(false);

    if (hasFailed) {
        return null;
    }

    return (
        <img
            src={url}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setHasFailed(true)}
            className={cn('bg-muted object-cover', className)}
        />
    );
}
