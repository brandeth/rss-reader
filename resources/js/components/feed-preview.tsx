import AppLogoIcon from '@/components/app-logo-icon';
import { RelativeTime } from '@/components/relative-time';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { PreviewArticle, StarterCategory } from '@/types';

/**
 * A picture of the app, drawn with recent articles from the starter feeds.
 */
export function FeedPreview({
    articles,
    categories,
}: {
    articles: PreviewArticle[];
    categories: StarterCategory[];
}) {
    return (
        <div
            role="img"
            aria-label="The article list in Frontpage, with feeds sorted into categories next to it."
            className="flex max-h-[34rem] overflow-hidden rounded-xl border bg-card font-sans text-card-foreground shadow-lg select-none"
        >
            <div className="hidden w-60 shrink-0 border-r bg-sidebar p-4 text-sm md:block">
                <p className="flex items-center gap-2 font-semibold">
                    <span className="flex size-7 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                        <AppLogoIcon className="size-4 fill-current" />
                    </span>
                    Frontpage
                </p>
                <p className="mt-5 rounded-md bg-selected px-2 py-1.5 font-medium text-selected-foreground">
                    All Items
                </p>
                {categories.slice(0, 3).map((category) => (
                    <div key={category.name} className="mt-4">
                        <p className="px-2 py-1 font-medium">{category.name}</p>
                        <ul className="mt-1 ml-3 border-l pl-2 text-muted-foreground">
                            {category.feeds.slice(0, 4).map((feed) => (
                                <li key={feed} className="truncate px-2 py-1">
                                    {feed}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            <div className="min-w-0 flex-1">
                <p className="border-b px-4 py-3 text-lg font-semibold tracking-tight md:px-6">
                    All Items
                </p>
                {articles.length > 0 ? (
                    <ul className="divide-y">
                        {articles.map((article) => (
                            <li
                                key={article.id}
                                className="flex gap-3 px-4 py-4 md:px-6"
                            >
                                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-unread" />
                                <div className="min-w-0 flex-1 space-y-1">
                                    <p className="truncate text-sm text-muted-foreground">
                                        {article.source} ·{' '}
                                        <RelativeTime date={article.date} />
                                    </p>
                                    <p className="line-clamp-2 font-semibold break-words">
                                        {article.title}
                                    </p>
                                    {article.summary && (
                                        <p className="line-clamp-2 text-sm break-words text-muted-foreground">
                                            {article.summary}
                                        </p>
                                    )}
                                </div>
                                <Badge
                                    variant="secondary"
                                    className="hidden self-start sm:inline-flex"
                                >
                                    {article.category}
                                </Badge>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="divide-y">
                        {[0, 1, 2, 3].map((row) => (
                            <div
                                key={row}
                                className="space-y-3 px-4 py-5 md:px-6"
                            >
                                <Skeleton className="h-3 w-32 animate-none" />
                                <Skeleton className="h-4 w-3/4 animate-none" />
                                <Skeleton className="h-3 w-full animate-none" />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
