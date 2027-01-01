import { usePage } from '@inertiajs/react';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { GuestBanner } from '@/components/guest-banner';
import { KeyboardShortcuts } from '@/components/keyboard-shortcuts';
import { MobileNav } from '@/components/mobile-nav';
import { PageBanner } from '@/components/page-banner';
import { ReaderHeader } from '@/components/reader-header';
import { SkipLink } from '@/components/skip-link';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
    title,
    icon,
    summary,
    hasBanner = false,
    isBannerFolded,
    backTo,
    actions,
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
                {/* Another page has another header, so that its summary is not announced as a change. */}
                {hasBanner && title ? (
                    <PageBanner
                        key={title}
                        title={title}
                        summary={summary}
                        isFolded={isBannerFolded}
                    />
                ) : backTo ? (
                    <ReaderHeader backTo={backTo} actions={actions} />
                ) : (
                    <AppSidebarHeader
                        key={title}
                        breadcrumbs={breadcrumbs}
                        title={title}
                        icon={icon}
                        summary={summary}
                    />
                )}
                {!backTo && <GuestBanner />}
                {children}
            </AppContent>
            <MobileNav />
            {sidebar && <KeyboardShortcuts sidebar={sidebar} />}
        </AppShell>
    );
}
