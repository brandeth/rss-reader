import { Link } from '@inertiajs/react';
import { Settings2, TriangleAlert } from 'lucide-react';
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { index as manageFeeds } from '@/routes/subscriptions';

export function NavManageFeeds({
    problemCount,
}: {
    /** How many feeds do not update. */
    problemCount: number;
}) {
    const { isCurrentUrl } = useCurrentUrl();

    return (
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
                            isCurrentUrl(manageFeeds()) ? 'page' : undefined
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
    );
}
