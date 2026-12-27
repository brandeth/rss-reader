import { usePage } from '@inertiajs/react';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { GuestBanner } from '@/components/guest-banner';
import { KeyboardShortcuts } from '@/components/keyboard-shortcuts';
import { MobileNav } from '@/components/mobile-nav';
import { SkipLink } from '@/components/skip-link';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
    title,
    backTo,
}: AppLayoutProps) {
    const { sidebar } = usePage().props;

    return (
        <AppShell variant="sidebar">
            <SkipLink />
            <AppSidebar />
            <AppContent
                variant="sidebar"
                id="main-content"
                tabIndex={-1}
                className="min-w-0 overflow-x-clip pb-14 outline-none md:pb-0"
            >
                <AppSidebarHeader
                    breadcrumbs={breadcrumbs}
                    title={title}
                    backTo={backTo}
                />
                {!backTo && <GuestBanner />}
                {children}
            </AppContent>
            <MobileNav />
            {sidebar && <KeyboardShortcuts sidebar={sidebar} />}
        </AppShell>
    );
}
