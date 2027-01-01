import { Link, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFeeds } from '@/components/nav-feeds';
import { NavMain } from '@/components/nav-main';
import { NavManageFeeds } from '@/components/nav-manage-feeds';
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
import { mainNavItems } from '@/lib/navigation';
import { dashboard } from '@/routes';
import { create } from '@/routes/subscriptions';

/**
 * The sidebar of larger screens. Phones have a panel with the feeds instead.
 */
export function AppSidebar() {
    const { isMobile } = useSidebar();
    const { sidebar } = usePage().props;

    if (isMobile) {
        return null;
    }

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
                        items={mainNavItems}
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
                <NavManageFeeds problemCount={sidebar?.problemCount ?? 0} />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
