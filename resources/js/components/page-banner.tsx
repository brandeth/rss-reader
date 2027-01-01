import type { ReactNode } from 'react';
import { BannerScene } from '@/components/banner-scene';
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
        <header className="relative isolate grid min-h-30 shrink-0 content-center items-center gap-x-2 px-4 pt-3 pb-7 [view-transition-name:banner] in-data-[contrast=high]:min-h-0 md:grid-cols-[auto_1fr] md:px-6 lg:pb-3 forced-colors:min-h-0">
            <SidebarTrigger className="-ml-1.5 max-md:hidden" />
            <h1 className="font-display text-3xl leading-tight transition-colors duration-700 md:text-4xl md:leading-tight">
                {title}
            </h1>
            <div className="text-sm transition-colors duration-700 md:col-start-2 md:text-base dark:text-foreground/85">
                {summary}
            </div>
            <BannerScene />
        </header>
    );
}
