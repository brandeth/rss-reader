import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

/**
 * The title of a page without a picture. It lines up with the centered content below, and the sidebar button stays at the side.
 */
export function AppSidebarHeader({
    breadcrumbs = [],
    title,
    isTitleHidden = false,
    icon,
    summary,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    title?: string;
    isTitleHidden?: boolean;
    icon?: ReactNode;
    summary?: ReactNode;
}) {
    return (
        <header
            className={cn(
                'flex min-h-14 shrink-0 items-center gap-2 border-b px-4 py-2 md:grid md:grid-cols-[minmax(auto,calc((100%-var(--container-page))/2+--spacing(4)))_1fr] md:px-6',
                isTitleHidden && 'max-md:sr-only',
            )}
        >
            <SidebarTrigger className="-ml-1.5 max-md:hidden" />
            {title ? (
                <div className="flex min-w-0 items-center gap-3">
                    {icon}
                    <div className="min-w-0 md:flex md:flex-wrap md:items-baseline md:gap-x-4">
                        <h1 className="font-display text-xl max-md:leading-tight">
                            {title}
                        </h1>
                        <div className="text-sm text-muted-foreground empty:hidden">
                            {summary}
                        </div>
                    </div>
                </div>
            ) : (
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            )}
        </header>
    );
}
