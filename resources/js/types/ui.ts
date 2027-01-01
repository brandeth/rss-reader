import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';

export type BackLink = { title: string; url: string };

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    title?: string;
    /** Shown before the title, but not in a picture of the sea. */
    icon?: ReactNode;
    /** A line below the title. */
    summary?: ReactNode;
    /** Show the title in a picture of the sea. */
    hasBanner?: boolean;
    /** Shown instead of the title. The page then needs its own h1. */
    backTo?: BackLink;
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
