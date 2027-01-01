import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Bookmark,
    Circle,
    CircleCheck,
    ALargeSmall,
    ExternalLink,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { ReadingControls } from '@/components/display-controls';
import { FeedIcon } from '@/components/feed-icon';
import { ReaderActions } from '@/components/reader-actions';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useShortcuts } from '@/hooks/use-shortcuts';
import { formatFullDate, formatShortDate } from '@/lib/dates';
import {
    isOpenedFromList,
    returnToList,
    setArticleRead,
} from '@/lib/read-state';
import { setArticleSaved } from '@/lib/saved-state';
import { show } from '@/routes/items';
import { show as showFeed } from '@/routes/subscriptions';
import type { ListQuery, ReaderPageProps } from '@/types';

export default function Reader({
    article,
    isRead,
    isSaved,
    list,
    previous,
    next,
}: ReaderPageProps) {
    const heading = useRef<HTMLHeadingElement>(null);
    const openedId = useRef<number | null>(null);

    useEffect(() => {
        if (openedId.current === article.id) {
            return;
        }

        // The link that was followed is gone or belongs to the previous article, so focus moves to this one.
        if (openedId.current !== null || isOpenedFromList()) {
            heading.current?.focus({ preventScroll: true });
        }

        openedId.current = article.id;

        if (!isRead) {
            setArticleRead(article.id, true);
        }
    }, [article.id, isRead]);

    const query: ListQuery = {
        list: list.type,
        id: list.id ?? undefined,
        in: list.in === 'all' ? undefined : list.in,
        filter: list.filter === 'unread' ? 'unread' : undefined,
        period: list.period ?? undefined,
        sort: list.sort === 'published' ? list.sort : undefined,
        search: list.search || undefined,
    };

    const openNeighbour = (neighbour: ReaderPageProps['next']) => {
        if (neighbour) {
            router.visit(show(neighbour.id, { query }), {
                replace: true,
                preserveState: true,
            });
        }
    };

    useShortcuts({
        j: () => openNeighbour(next),
        k: () => openNeighbour(previous),
        v: () => {
            if (article.url) {
                window.open(article.url, '_blank', 'noopener,noreferrer');
            }
        },
        s: () => setArticleSaved(article.id, !isSaved),
        m: () => setArticleRead(article.id, !isRead),
        u: () => {
            if (!returnToList(list.url)) {
                router.visit(list.url);
            }
        },
    });

    return (
        <>
            <Head title={article.title} />
            <div className="mx-auto w-full max-w-(--article-width) px-4 pt-5 pb-8 md:px-6 md:py-12">
                <article dir="auto">
                    <header className="space-y-3 md:space-y-4 md:border-b md:pb-6">
                        <p className="flex items-center gap-2 text-sm text-muted-foreground">
                            <FeedIcon url={article.source.iconUrl} />
                            <Link
                                href={showFeed(article.source.id)}
                                className="hover:underline"
                            >
                                {article.source.title}
                            </Link>
                        </p>
                        <h1
                            ref={heading}
                            tabIndex={-1}
                            className="text-xl font-semibold tracking-tight break-words outline-none md:text-2xl"
                        >
                            {article.title}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {article.author && `${article.author} · `}
                            {!article.hasDate && 'Found '}
                            <time dateTime={article.date}>
                                <span
                                    className="md:hidden"
                                    suppressHydrationWarning
                                >
                                    {formatShortDate(article.date)}
                                </span>
                                <span
                                    className="max-md:hidden"
                                    suppressHydrationWarning
                                >
                                    {formatFullDate(article.date)}
                                </span>
                            </time>
                        </p>
                        {/* Phones have these in the header of the page. */}
                        <Collapsible className="flex flex-wrap gap-2 max-md:hidden">
                            {article.url && (
                                <OriginalLink url={article.url}>
                                    Read original
                                </OriginalLink>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setArticleSaved(article.id, !isSaved)
                                }
                            >
                                <Bookmark
                                    aria-hidden="true"
                                    className={
                                        isSaved
                                            ? 'fill-current text-primary'
                                            : undefined
                                    }
                                />
                                {isSaved
                                    ? 'Remove from saved'
                                    : 'Save for later'}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setArticleRead(article.id, !isRead)
                                }
                            >
                                {isRead ? (
                                    <Circle aria-hidden="true" />
                                ) : (
                                    <CircleCheck aria-hidden="true" />
                                )}
                                {isRead ? 'Mark as unread' : 'Mark as read'}
                            </Button>
                            <CollapsibleTrigger asChild>
                                <Button variant="outline" size="sm">
                                    <ALargeSmall aria-hidden="true" />
                                    Text settings
                                </Button>
                            </CollapsibleTrigger>
                            <CollapsibleContent
                                role="group"
                                aria-label="Text settings"
                                className="mt-2 w-full rounded-lg border p-4"
                            >
                                <ReadingControls />
                            </CollapsibleContent>
                        </Collapsible>
                    </header>

                    {article.content ? (
                        <>
                            <p className="sr-only">
                                Links in this article open in a new tab.
                            </p>
                            {/* Sanitized on the server by the PrepareArticle action. */}
                            <div
                                className="article-content pt-5 md:pt-8"
                                dangerouslySetInnerHTML={{
                                    __html: article.content,
                                }}
                            />
                        </>
                    ) : (
                        <div className="space-y-4 pt-5 md:pt-8">
                            {article.summary && (
                                <p className="article-content">
                                    {article.summary}
                                </p>
                            )}
                            <p className="text-sm text-muted-foreground">
                                This feed only shares a preview.
                                {article.url &&
                                    ` Read the full article on ${article.source.title}.`}
                            </p>
                        </div>
                    )}

                    {article.url && (
                        <footer className="pt-8">
                            <OriginalLink url={article.url}>
                                Read on {article.source.title}
                            </OriginalLink>
                        </footer>
                    )}
                </article>

                {(previous || next) && (
                    <nav
                        aria-label="Articles"
                        className="mt-10 grid gap-3 border-t pt-6 sm:grid-cols-2"
                    >
                        {previous && (
                            <NeighbourLink
                                label="Previous"
                                title={previous.title}
                                href={show.url(previous.id, { query })}
                            />
                        )}
                        {next && (
                            <NeighbourLink
                                label="Next"
                                title={next.title}
                                href={show.url(next.id, { query })}
                            />
                        )}
                    </nav>
                )}
            </div>
        </>
    );
}

function OriginalLink({ url, children }: { url: string; children: ReactNode }) {
    return (
        <Button
            variant="outline"
            size="sm"
            asChild
            className="h-auto min-h-8 whitespace-normal pointer-coarse:min-h-11"
        >
            <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" />
                <span>
                    {children}
                    <span className="sr-only"> (opens in new tab)</span>
                </span>
            </a>
        </Button>
    );
}

/**
 * Replaces the current article in the browser history, so that going back returns to the list.
 */
function NeighbourLink({
    label,
    title,
    href,
}: {
    label: 'Previous' | 'Next';
    title: string;
    href: string;
}) {
    const isNext = label === 'Next';

    return (
        <Link
            href={href}
            replace
            preserveState
            prefetch
            className={
                isNext
                    ? 'flex min-h-16 flex-col gap-1 rounded-lg border p-4 hover:bg-accent sm:col-start-2 sm:text-right'
                    : 'flex min-h-16 flex-col gap-1 rounded-lg border p-4 hover:bg-accent'
            }
        >
            <span
                className={`flex items-center gap-1 text-sm text-muted-foreground ${isNext ? 'sm:justify-end' : ''}`}
            >
                {!isNext && <ArrowLeft aria-hidden="true" className="size-4" />}
                {label}
                <span className="sr-only">:</span>
                {isNext && <ArrowRight aria-hidden="true" className="size-4" />}
            </span>
            <span className="line-clamp-2 text-base font-medium break-words">
                {title}
            </span>
        </Link>
    );
}

Reader.layout = (props: ReaderPageProps) => ({
    backTo: {
        title: props.list.title,
        url: props.list.url,
        isTitleRepeated: props.list.title === props.article.source.title,
    },
    actions: <ReaderActions {...props} />,
});
