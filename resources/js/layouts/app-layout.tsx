import { Head } from '@inertiajs/react';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import type { AppLayoutProps } from '@/types';

export default function AppLayout({ children, ...props }: AppLayoutProps) {
    return (
        <>
            <Head>
                <meta
                    head-key="description"
                    name="description"
                    content="New articles from the sites you follow, in one calm place without ads or noise."
                />
            </Head>
            <AppLayoutTemplate {...props}>{children}</AppLayoutTemplate>
        </>
    );
}
