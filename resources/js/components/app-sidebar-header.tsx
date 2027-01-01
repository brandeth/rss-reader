import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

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
                'flex min-h-14 shrink-0 items-center gap-2 border-b px-4 py-2',
                isTitleHidden && 'max-md:sr-only',
            )}
        >
            <SidebarTrigger className="-ml-1 max-md:hidden" />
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
