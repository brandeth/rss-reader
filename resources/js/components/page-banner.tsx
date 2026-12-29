import type { ReactNode } from 'react';
import day from '../../images/hero/day/banner.svg';
import { NightScene } from '@/components/night-scene';
import { SidebarTrigger } from '@/components/ui/sidebar';

/**
 * The title of a main page in front of the sea. High contrast leaves the picture out.
 */
export function PageBanner({
    title,
    summary,
}: {
    title: string;
    summary: ReactNode;
}) {
    return (
        <header className="relative grid min-h-30 shrink-0 grid-cols-[auto_1fr] content-center items-center gap-x-2 px-4 pt-3 pb-7 in-data-[contrast=high]:min-h-0 md:px-6 lg:pb-3 forced-colors:min-h-0">
            {/* The server does not know the theme, so both pictures are on the page. The browser only loads the one it shows. */}
            <NightScene className="absolute inset-x-0 top-0 hidden h-30 in-data-[contrast=high]:hidden dark:block forced-colors:hidden" />
            {/* The edges of a faded box can stay visible, so it is a pixel larger than the picture. */}
            <div
                aria-hidden="true"
                className="absolute top-0 right-0 h-[calc(7.5rem+1px)] w-full max-w-[calc(37.5rem+1px)] overflow-hidden mask-linear-[to_right,transparent_50%,black_85%] in-data-[contrast=high]:hidden lg:mask-linear-[to_right,transparent_15%,black_60%] dark:hidden forced-colors:hidden"
            >
                <img
                    src={day}
                    alt=""
                    loading="lazy"
                    width={960}
                    height={192}
                    className="absolute top-0 right-0 h-30 w-auto max-w-none"
                />
            </div>
            <SidebarTrigger className="relative -ml-1.5" />
            <h1 className="relative font-display text-3xl leading-tight md:text-4xl md:leading-tight">
                {title}
            </h1>
            <div className="relative col-start-2 text-sm text-muted-foreground md:text-base dark:text-foreground/85">
                {summary}
            </div>
        </header>
    );
}
