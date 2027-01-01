import {
    Bookmark,
    BookOpen,
    CheckCheck,
    Circle,
    CircleCheck,
    Ellipsis,
    Plus,
    RefreshCw,
} from 'lucide-react';
import day from '../../images/hero/day/banner.svg';
import night from '../../images/hero/night/banner.svg';
import AppLogo from '@/components/app-logo';
import { LandingThumbnail } from '@/components/landing-picture';
import { LandingGround } from '@/components/landing-ground';
import { SunAndMoon } from '@/components/sun-and-moon';
import { mainNavItems } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const counts: Record<string, number> = { 'All Items': 12, Saved: 4 };

const categories = [
    { title: 'Nature', count: 5 },
    { title: 'Travel', count: 4 },
    { title: 'Slow living', count: 3 },
];

const articles = [
    {
        picture: 'lighthouse-keeper',
        source: 'Field Notes',
        date: '2h ago',
        category: 'Travel',
        title: 'The Quiet Work of a Lighthouse Keeper',
        summary:
            'There’s a particular kind of quiet on the coast: a steady, comforting hush that makes space for slower work.',
        hasContent: true,
    },
    {
        picture: 'misty-peaks',
        source: 'Ridge Journal',
        date: '5h ago',
        category: 'Nature',
        title: 'Among the Misty Peaks',
        summary:
            'We left before sunrise and walked into the clouds, with nothing to hear but our own steps.',
        isRead: true,
    },
    {
        picture: 'slow-mornings',
        source: 'Slow Coast',
        date: '8h ago',
        category: 'Slow living',
        title: 'The Case for Slower Mornings',
        summary:
            'A warm cup, an open window and one good story can change the rest of the day.',
        hasContent: true,
        isSaved: true,
    },
];

/**
 * A picture of the app with made-up articles. It follows the look of the list of all items, so change it along with that page.
 */
export function AppWindow({ className }: { className?: string }) {
    return (
        <div
            role="img"
            aria-label="Cove with its list of all items: three articles from three sites, below a picture of a harbor."
            className={cn(
                'relative isolate flex overflow-hidden rounded-2xl p-px text-left font-sans text-card-foreground shadow-2xl select-none',
                // Otherwise, the ground and the edge below have its colors.
                'in-data-[contrast=high]:border in-data-[contrast=high]:bg-card in-data-[contrast=high]:p-0 forced-colors:border forced-colors:bg-card forced-colors:p-0',
                className,
            )}
        >
            <LandingGround of="card" className="absolute inset-0 -z-10" />
            <LandingGround
                of="edge"
                className="absolute inset-0 z-10 rounded-[inherit]"
            />
            <Sidebar />
            <div className="@container min-w-0 flex-1">
                <Banner />
                <div data-blends="">
                    <div className="flex h-14 items-center border-b px-4 md:px-6">
                        <p className="flex h-full items-center border-y-3 border-transparent border-b-primary px-3 font-semibold text-selected-foreground">
                            All
                        </p>
                        <p className="px-4 font-medium text-muted-foreground">
                            Unread
                        </p>
                        <div className="ml-auto hidden gap-2 text-sm font-medium @xl:flex">
                            <p className={buttonClass}>
                                <RefreshCw className="size-4" />
                                Refresh
                            </p>
                            <p className={buttonClass}>
                                <CheckCheck className="size-4" />
                                Mark all read
                            </p>
                        </div>
                        <p className={cn(buttonClass, 'ml-auto @xl:hidden')}>
                            <Ellipsis className="size-4" />
                        </p>
                    </div>
                    <p className="flex items-center gap-4 px-4 pt-5 pb-2 text-xs font-semibold tracking-widest text-selected-foreground uppercase after:h-px after:flex-1 after:bg-border md:px-6">
                        Today
                    </p>
                    <ul className="divide-y">
                        {articles.map((article) => (
                            <Article key={article.title} {...article} />
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}

const buttonClass =
    'flex h-8 items-center gap-2 rounded-md border border-input px-3';

function Sidebar() {
    return (
        <div
            data-blends=""
            className="hidden w-52 shrink-0 border-r bg-sidebar text-sm text-sidebar-foreground lg:block"
        >
            <div className="p-2">
                <p className="flex h-12 items-center gap-2 px-2">
                    <AppLogo />
                </p>
                <p className="mt-1 flex h-9 items-center justify-center gap-2 rounded-md bg-primary font-semibold text-primary-foreground">
                    <Plus className="size-4" />
                    Add feed
                </p>
            </div>
            <ul className="space-y-1 p-2">
                {mainNavItems.map(({ title, icon: Icon }, index) => (
                    <li
                        key={title}
                        className={cn(
                            'flex h-8 items-center gap-2 rounded-md px-2',
                            index === 0 &&
                                'bg-selected font-medium text-selected-foreground',
                        )}
                    >
                        {Icon && <Icon className="size-4" />}
                        {title}
                        <Count value={counts[title]} />
                    </li>
                ))}
            </ul>
            <div className="border-t px-2 pt-4">
                <p className="px-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                    Categories
                </p>
                <ul className="mt-2">
                    {categories.map(({ title, count }) => (
                        <li key={title} className="flex h-8 items-center px-2">
                            {title}
                            <Count value={count} />
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

function Count({ value }: { value?: number }) {
    return (
        <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
            {value}
        </span>
    );
}

function Banner() {
    return (
        <div className="relative isolate flex h-30 flex-col justify-center overflow-hidden rounded-t-[calc(1rem-1px)] px-4 pb-4 in-data-[contrast=high]:h-auto in-data-[contrast=high]:py-4 md:px-6 md:pb-0 lg:rounded-tl-none forced-colors:h-auto forced-colors:py-4">
            <div data-blends="">
                <p className="font-display text-3xl leading-tight md:text-4xl md:leading-tight">
                    All Items
                </p>
                <p className="text-sm md:text-base dark:text-foreground/85">
                    12 unread · <span className="max-sm:hidden">Updated </span>
                    2m ago
                </p>
            </div>
            <div className="day-and-night pointer-events-none absolute inset-0 -z-10 in-data-[contrast=high]:hidden forced-colors:hidden">
                {/* The styles choose the picture, because the server does not know the theme. */}
                <div data-theme="light">
                    <img
                        src={day}
                        alt=""
                        loading="lazy"
                        className="h-30 w-full max-w-none"
                    />
                </div>
                <div data-theme="dark">
                    <img
                        src={night}
                        alt=""
                        loading="lazy"
                        className="h-30 w-full max-w-none"
                    />
                </div>
                <div className="banner-sky absolute inset-0">
                    <SunAndMoon />
                </div>
            </div>
        </div>
    );
}

function Article({
    picture,
    source,
    date,
    category,
    title,
    summary,
    hasContent = false,
    isRead = false,
    isSaved = false,
}: {
    picture: string;
    source: string;
    date: string;
    category: string;
    title: string;
    summary: string;
    hasContent?: boolean;
    isRead?: boolean;
    isSaved?: boolean;
}) {
    const ReadIcon = isRead ? Circle : CircleCheck;

    return (
        <li className="flex gap-3 px-4 py-3 md:px-6">
            <span
                className={cn(
                    'mt-1.5 size-2 shrink-0 rounded-full',
                    !isRead && 'bg-unread',
                )}
            />
            <div className="min-w-0 flex-1 space-y-0.5">
                <p className="flex items-center gap-2 text-sm whitespace-nowrap text-muted-foreground">
                    <LandingThumbnail name={picture} />
                    {source}
                    <span>·</span>
                    {date}
                    <span className="max-sm:hidden">·</span>
                    <span className="max-sm:hidden">{category}</span>
                </p>
                <p
                    className={
                        isRead ? 'text-muted-foreground' : 'font-semibold'
                    }
                >
                    {title}
                </p>
                <p className="line-clamp-2 text-sm text-muted-foreground @xl:line-clamp-1">
                    {summary}
                </p>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-5 pt-1 text-muted-foreground @xl:flex-row @xl:pt-0">
                {hasContent && (
                    <span className="hidden items-center gap-2 text-sm font-medium text-primary @xl:flex">
                        <BookOpen className="size-4" />
                        Read here
                    </span>
                )}
                <Bookmark
                    className={cn(
                        'size-4',
                        isSaved && 'fill-current text-primary',
                    )}
                />
                <ReadIcon className="size-4" />
            </div>
        </li>
    );
}
