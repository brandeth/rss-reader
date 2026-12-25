import { BackToList } from '@/components/back-to-list';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BackLink, BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
    title,
    backTo,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    title?: string;
    backTo?: BackLink;
}) {
    return (
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b px-4 py-2">
            <SidebarTrigger className="-ml-1" />
            {backTo ? (
                <BackToList {...backTo} />
            ) : title ? (
                <h1 className="text-lg font-semibold tracking-tight">
                    {title}
                </h1>
            ) : (
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            )}
        </header>
    );
}
