import type { ReactNode } from 'react';
import { BackToList } from '@/components/back-to-list';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BackLink, BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
    title,
    icon,
    summary,
    backTo,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    title?: string;
    icon?: ReactNode;
    summary?: ReactNode;
    backTo?: BackLink;
}) {
    return (
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b px-4 py-2">
            <SidebarTrigger className="-ml-1 max-md:hidden" />
            {backTo ? (
                <BackToList {...backTo} />
            ) : title ? (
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
