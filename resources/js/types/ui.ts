import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';

export type BackLink = { title: string; url: string };

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    title?: string;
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
