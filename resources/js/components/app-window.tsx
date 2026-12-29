import { Bookmark, Compass, Newspaper, Plus, Rows3 } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { LandingPicture, LandingThumbnail } from '@/components/landing-picture';
import { cn } from '@/lib/utils';

const pages = [
    { icon: Rows3, title: 'All Items' },
    { icon: Newspaper, title: 'Digest' },
    { icon: Bookmark, title: 'Saved' },
    { icon: Compass, title: 'Discover' },
];

const articles = [
    {
        picture: 'lighthouse-keeper',
        source: 'Field Notes',
        date: '2h ago',
        title: 'The Quiet Work of a Lighthouse Keeper',
    },
    {
        picture: 'misty-peaks',
        source: 'Ridge Journal',
        date: '5h ago',
        title: 'Among the Misty Peaks',
    },
    {
        picture: 'slow-mornings',
        source: 'Slow Coast',
        date: '8h ago',
        title: 'The Case for Slower Mornings',
    },
];

/**
 * A picture of the app with made-up articles, and one of them open on top.
 */
export function AppWindow({ className }: { className?: string }) {
    const [first] = articles;

    return (
        <div
            role="img"
            aria-label="Cove with a list of articles from three sites. One of them is open to read, without anything around it."
            className={cn('relative font-sans select-none', className)}
        >
            <div className="flex overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xl md:min-h-104">
                <div className="hidden w-48 shrink-0 border-r bg-sidebar p-4 text-sm font-medium lg:block">
                    <p className="flex items-center gap-2">
                        <AppLogo />
                    </p>
                    <p className="mt-5 flex items-center justify-center gap-2 rounded-md bg-primary py-2 text-primary-foreground">
                        <Plus className="size-4" />
                        Add feed
                    </p>
                    <ul className="mt-4 space-y-1">
                        {pages.map((page, index) => (
                            <li
                                key={page.title}
                                className={cn(
                                    'flex items-center gap-2.5 rounded-md px-2 py-1.5',
                                    index === 0 &&
                                        'bg-selected text-selected-foreground',
                                )}
                            >
                                <page.icon className="size-4" />
                                {page.title}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="min-w-0 flex-1 p-4 md:p-6">
                    <p className="font-editorial text-2xl font-semibold">
                        Today
                    </p>
                    <ul className="mt-4 divide-y md:w-1/2 md:pr-2">
                        {articles.map((article, index) => (
                            <li
                                key={article.title}
                                className={cn(
                                    'flex items-center gap-3 px-3 py-4',
                                    index === 0 &&
                                        'rounded-lg bg-selected text-selected-foreground',
                                )}
                            >
                                <span
                                    className={cn(
                                        'size-2 shrink-0 rounded-full',
                                        index !== 1 && 'bg-unread',
                                    )}
                                />
                                <LandingThumbnail name={article.picture} />
                                <div className="min-w-0">
                                    <p className="text-xs">
                                        {article.source} · {article.date}
                                    </p>
                                    <p className="mt-0.5 font-editorial leading-snug font-semibold">
                                        {article.title}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <div className="absolute top-10 right-[-2%] hidden w-[48%] rounded-2xl border bg-popover p-5 text-popover-foreground shadow-2xl md:block lg:w-[43%] lg:p-6">
                <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    {first.source} · {first.date}
                    <Bookmark className="ml-auto size-4" />
                </p>
                <p className="mt-3 font-editorial text-2xl leading-tight font-semibold text-balance lg:text-3xl">
                    {first.title}
                </p>
                <LandingPicture
                    name="lighthouse-keeper"
                    width={960}
                    height={317}
                    className="mt-4 aspect-5/2 w-full rounded-lg object-cover"
                />
                <p className="mt-4 text-sm leading-relaxed">
                    There’s a particular kind of quiet on the coast: a steady,
                    comforting hush that makes space for slower work, clearer
                    thoughts, and a deeper sense of place.
                </p>
            </div>
        </div>
    );
}
