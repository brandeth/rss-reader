import { createInertiaApp } from '@inertiajs/react';
import { RouteAnnouncer } from '@/components/route-announcer';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { initializeDisplaySettings } from '@/hooks/use-display-settings';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { forgetOldScrollPosition } from '@/lib/scroll-position';

const appName = import.meta.env.VITE_APP_NAME || 'Cove';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'accessibility':
            case name === 'onboarding':
                return null;
            // Opened by visitors who are not logged in yet, which the layout of the app does not support.
            case name === 'guest':
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <RouteAnnouncer />
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#2563eb',
    },
});

// This will set light / dark mode on load...
initializeTheme();
initializeDisplaySettings();

forgetOldScrollPosition();
