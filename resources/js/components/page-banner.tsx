import type { ReactNode } from 'react';
import day from '../../images/hero/day/banner.svg';
import night from '../../images/hero/night/banner.svg';
import { SidebarTrigger } from '@/components/ui/sidebar';

/**
 * The title of a main page, with the sea on the right. The picture fades out behind the text, and high contrast leaves it out.
 */
export function PageBanner({
    title,
    summary,
}: {
    title: string;
    summary: ReactNode;
}) {
    return (
        <header className="relative flex shrink-0 flex-col items-start px-4 pt-2 in-data-[contrast=high]:h-auto! md:h-48 md:px-6 md:pt-3 forced-colors:h-auto!">
            <div
                aria-hidden="true"
                className="absolute top-0 right-0 h-[calc(5.5rem+1px)] w-full max-w-[calc(60rem+1px)] overflow-hidden mask-linear-[to_right,transparent_25%,black_70%] in-data-[contrast=high]:hidden md:h-[calc(12rem+1px)] md:mask-linear-[to_right,transparent_15%,black_60%] forced-colors:hidden"
            >
                {/* The edges of a faded box can stay visible, so it is a pixel larger than the picture. The server does not know the theme, so both are on the page. The browser only loads the one it shows. */}
                {[
                    { src: day, className: 'dark:hidden' },
                    { src: night, className: 'hidden dark:block' },
                ].map(({ src, className }) => (
                    <img
                        key={src}
                        src={src}
                        alt=""
                        loading="lazy"
                        width={960}
                        height={192}
                        className={`absolute top-0 right-0 h-22 w-auto max-w-none md:h-48 ${className}`}
                    />
                ))}
            </div>
            <SidebarTrigger className="relative -ml-1.5" />
            <h1 className="relative font-display text-3xl leading-tight md:mt-1 md:text-[2.75rem] md:leading-tight">
                {title}
            </h1>
            <div className="relative pt-2 text-sm text-muted-foreground md:pt-0 md:text-base">
                {summary}
            </div>
        </header>
    );
}
