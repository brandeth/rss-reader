import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';

export type BackLink = {
    title: string;
    url: string;
    /** The page shows the same title below the link, so phones only say "Back". */
    isTitleRepeated?: boolean;
};

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    title?: string;
    /** Phones have the page's own bar at the top instead of the title, which is then only for screen readers. */
    isTitleHidden?: boolean;
    /** Shown before the title, but not in a picture of the sea. */
    icon?: ReactNode;
    /** A line below the title. */
    summary?: ReactNode;
    /** Show the title in a picture of the sea. */
    hasBanner?: boolean;
    /** Shown instead of the title. The page then needs its own h1. */
    backTo?: BackLink;
    /** Shown on phones at the other end of the header with the link back. */
    actions?: ReactNode;
};

export type AppVariant = 'header' | 'sidebar';

export type FlashToast = {
    type: 'success' | 'info' | 'warning' | 'error';
    message: string;
    undoUrl?: string;
};

export type AuthLayoutProps = {
    children?: ReactNode;
    name?: string;
    title?: string;
    description?: string;
};
