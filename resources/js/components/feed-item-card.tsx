import { Link } from '@inertiajs/react';
import { BookOpen, Circle, CircleCheck } from 'lucide-react';
import { FeedIcon } from '@/components/feed-icon';
import { RelativeTime } from '@/components/relative-time';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { openInReader, setItemRead } from '@/lib/read-state';
import { cn } from '@/lib/utils';
import { show } from '@/routes/items';
import type { FeedItem, ItemScope } from '@/types';

export function FeedItemCard({
    item,
    scope,
    filter,
}: {
    item: FeedItem;
    scope: ItemScope;
    filter: 'all' | 'unread';
}) {
    const showSource = scope.type !== 'feed';
    const toggleLabel = item.isRead ? 'Mark as unread' : 'Mark as read';
    const markAsRead = () => setItemRead(item, true);

    return (
        <article className="group relative flex gap-3 py-4 pr-2 pl-4 hover:bg-accent/50 md:pl-6">
            <span
                aria-hidden="true"
                className={cn(
                    'mt-1.5 size-2 shrink-0 rounded-full',
                    item.isRead ? 'bg-transparent' : 'bg-unread',
                )}
            />
            <div className="min-w-0 flex-1 space-y-1">
                <p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                    {showSource && (
                        <>
                            <FeedIcon url={item.source.iconUrl} />
                            <span className="truncate">
                                {item.source.title}
                            </span>
                            <span aria-hidden="true">·</span>
                        </>
                    )}
                    <span className="shrink-0">
                        {!item.hasDate && 'Found '}
                        <RelativeTime date={item.date} />
                    </span>
                </p>
                <h3
                    className={cn(
                        'text-base break-words',
                        item.isRead
                            ? 'font-normal text-muted-foreground'
                            : 'font-semibold',
                    )}
                >
                    {!item.isRead && <span className="sr-only">Unread: </span>}
                    {item.url ? (
                        <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={markAsRead}
                            onAuxClick={(event) =>
                                event.button === 1 && markAsRead()
                            }
                            data-item-link={item.id}
                            className="group-hover:underline after:absolute after:inset-0"
                        >
                            {item.title}
                            <span className="sr-only"> (opens in new tab)</span>
                        </a>
                    ) : (
                        item.title
                    )}
                </h3>
                {item.summary && (
                    <p className="line-clamp-2 text-sm break-words text-muted-foreground">
                        {item.summary}
                    </p>
                )}
                {(item.hasContent || (showSource && item.category)) && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        {showSource && item.category && (
                            <Badge variant="secondary">{item.category}</Badge>
                        )}
                        {item.hasContent && (
                            <Button
                                variant="link"
                                size="sm"
                                asChild
                                className="relative z-10 h-6 px-0 has-[>svg]:px-0"
                            >
                                <Link
                                    href={show(item.id, {
                                        query: {
                                            list: scope.type,
                                            id: scope.id ?? undefined,
                                            filter:
                                                filter === 'unread'
                                                    ? filter
                                                    : undefined,
                                        },
                                    })}
                                    onClick={() => openInReader(item)}
                                >
                                    <BookOpen aria-hidden="true" />
                                    Read here
                                    <span className="sr-only">
                                        : {item.title}
                                    </span>
                                </Link>
                            </Button>
                        )}
                    </div>
                )}
            </div>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${toggleLabel}: ${item.title}`}
                        onClick={() => setItemRead(item, !item.isRead)}
                        className="relative z-10 shrink-0 text-muted-foreground"
                    >
                        {item.isRead ? (
                            <Circle aria-hidden="true" />
                        ) : (
                            <CircleCheck aria-hidden="true" />
                        )}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>{toggleLabel}</TooltipContent>
            </Tooltip>
        </article>
    );
}
