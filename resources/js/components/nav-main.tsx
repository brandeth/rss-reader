import { Link } from '@inertiajs/react';
import { NavCount } from '@/components/nav-count';
import {
    SidebarGroup,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import { dashboard, saved } from '@/routes';
import type { NavItem } from '@/types';

export function NavMain({
    items,
    unreadCount = 0,
    savedCount = 0,
}: {
    items: NavItem[];
    unreadCount?: number;
    savedCount?: number;
}) {
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <SidebarGroup>
            <SidebarMenu>
                {items.map((item) => {
                    const isActive = isCurrentUrl(item.href);

                    return (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                isActive={isActive}
                                tooltip={{ children: item.title }}
                                className="data-[active=true]:bg-selected data-[active=true]:text-selected-foreground"
                            >
                                <Link
                                    href={item.href}
                                    prefetch
                                    aria-current={isActive ? 'page' : undefined}
                                >
                                    {item.icon && (
                                        <item.icon aria-hidden="true" />
                                    )}
                                    <span>{item.title}</span>
                                    {toUrl(item.href) === dashboard.url() && (
                                        <NavCount count={unreadCount} />
                                    )}
                                    {toUrl(item.href) === saved.url() && (
                                        <NavCount
                                            count={savedCount}
                                            label="saved"
                                        />
                                    )}
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    );
                })}
            </SidebarMenu>
        </SidebarGroup>
    );
}
