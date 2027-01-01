import { Link, router, usePage } from '@inertiajs/react';
import { Plus, Settings2, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import AppLogo from '@/components/app-logo';
import { NavFeeds } from '@/components/nav-feeds';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { mainNavItems, mobileSidebarItems } from '@/lib/navigation';
import { dashboard } from '@/routes';
import { create, index as manageFeeds } from '@/routes/subscriptions';

export function AppSidebar() {
    const { isMobile, setOpenMobile } = useSidebar();
    const { sidebar } = usePage().props;
    const { isCurrentUrl } = useCurrentUrl();
    const problemCount = sidebar?.problemCount ?? 0;

    // The layout persists between visits, so the mobile drawer must be closed.
    useEffect(
        () => router.on('navigate', () => setOpenMobile(false)),
        [setOpenMobile],
    );

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip={{ children: 'Add feed' }}
                            className="h-9 justify-center bg-primary font-semibold text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground active:bg-primary-hover active:text-primary-foreground"
                        >
                            <Link href={create()} prefetch>
                                <Plus aria-hidden="true" />
                                <span className="group-data-[collapsible=icon]:sr-only">
                                    Add feed
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <nav aria-label="Main">
                    <NavMain
                        items={isMobile ? mobileSidebarItems : mainNavItems}
                        unreadCount={sidebar?.unreadCount}
                        savedCount={sidebar?.savedCount}
                    />
                </nav>
                {sidebar && (
                    <nav
                        aria-label="Feeds"
                        className="border-t group-data-[collapsible=icon]:border-t-0"
                    >
                        <NavFeeds sidebar={sidebar} />
                    </nav>
                )}
            </SidebarContent>

            <SidebarFooter className="border-t">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            asChild
                            isActive={isCurrentUrl(manageFeeds())}
                            tooltip={{ children: 'Manage feeds' }}
                            className="group-data-[collapsible=icon]:justify-center data-[active=true]:bg-selected data-[active=true]:text-selected-foreground"
                        >
                            <Link
                                href={manageFeeds()}
                                prefetch
                                aria-current={
                                    isCurrentUrl(manageFeeds())
                                        ? 'page'
                                        : undefined
                                }
                            >
                                <Settings2 aria-hidden="true" />
                                <span className="grid group-data-[collapsible=icon]:sr-only">
                                    <span>Manage feeds</span>
                                    {problemCount > 0 && (
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <TriangleAlert
                                                aria-hidden="true"
                                                className="size-3.5 text-warning"
                                            />
                                            {problemCount === 1
                                                ? '1 feed needs attention'
                                                : `${problemCount} feeds need attention`}
                                        </span>
                                    )}
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
