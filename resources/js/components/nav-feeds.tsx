import { Link } from '@inertiajs/react';
import { ChevronRight, Plus, TriangleAlert } from 'lucide-react';
import { FeedIcon } from '@/components/feed-icon';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { UnreadCount } from '@/components/unread-count';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { show as showCategory, uncategorized } from '@/routes/categories';
import { create, show as showFeed } from '@/routes/subscriptions';
import type { NavItem, SidebarData, SidebarGroupData } from '@/types';

const activeStyle =
    'data-[active=true]:bg-selected data-[active=true]:text-selected-foreground';

function CategoryItem({
    name,
    href,
    group,
}: {
    name: string;
    href: NavItem['href'];
    group: SidebarGroupData;
}) {
    const { isCurrentUrl } = useCurrentUrl();
    const isActive = isCurrentUrl(href);

    return (
        <Collapsible defaultOpen asChild>
            <SidebarMenuItem>
                <div className="flex items-center">
                    <CollapsibleTrigger
                        aria-label={`Feeds in ${name}`}
                        className="group/trigger flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-sidebar-accent pointer-coarse:size-11"
                    >
                        <ChevronRight
                            aria-hidden="true"
                            className="size-4 transition-transform group-data-[state=open]/trigger:rotate-90"
                        />
                    </CollapsibleTrigger>
                    <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        className={activeStyle}
                    >
                        <Link
                            href={href}
                            prefetch
                            aria-current={isActive ? 'page' : undefined}
                        >
                            <span className="truncate font-medium">{name}</span>
                            <UnreadCount count={group.unreadCount} />
                        </Link>
                    </SidebarMenuButton>
                </div>
                <CollapsibleContent>
                    {group.feeds.length > 0 ? (
                        <SidebarMenuSub className="mr-0 pr-0">
                            {group.feeds.map((feed) => {
                                const isActiveFeed = isCurrentUrl(
                                    showFeed(feed.id),
                                );

                                return (
                                    <SidebarMenuSubItem key={feed.id}>
                                        <SidebarMenuSubButton
                                            asChild
                                            isActive={isActiveFeed}
                                            className={activeStyle}
                                        >
                                            <Link
                                                href={showFeed(feed.id)}
                                                prefetch
                                                aria-current={
                                                    isActiveFeed
                                                        ? 'page'
                                                        : undefined
                                                }
                                            >
                                                <FeedIcon url={feed.iconUrl} />
                                                <span className="truncate">
                                                    {feed.title}
                                                </span>
                                                {(feed.health === 'error' ||
                                                    feed.health === 'dead') && (
                                                    <>
                                                        <TriangleAlert
                                                            aria-hidden="true"
                                                            className="text-warning!"
                                                        />
                                                        <span className="sr-only">
                                                            , not updating
                                                        </span>
                                                    </>
                                                )}
                                                <UnreadCount
                                                    count={feed.unreadCount}
                                                />
                                            </Link>
                                        </SidebarMenuSubButton>
                                    </SidebarMenuSubItem>
                                );
                            })}
                        </SidebarMenuSub>
                    ) : (
                        <p className="py-1 pl-10 text-xs text-muted-foreground">
                            No feeds yet
                        </p>
                    )}
                </CollapsibleContent>
            </SidebarMenuItem>
        </Collapsible>
    );
}

export function NavFeeds({ sidebar }: { sidebar: SidebarData }) {
    return (
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <div className="flex items-center justify-between">
                <SidebarGroupLabel>Categories</SidebarGroupLabel>
                <Link
                    href={create()}
                    prefetch
                    className="flex size-8 items-center justify-center rounded-md hover:bg-sidebar-accent pointer-coarse:size-11"
                >
                    <Plus aria-hidden="true" className="size-4" />
                    <span className="sr-only">Add feed</span>
                </Link>
            </div>
            <SidebarMenu>
                {sidebar.categories.map((category) => (
                    <CategoryItem
                        key={category.id}
                        name={category.name}
                        href={showCategory(category.id)}
                        group={category}
                    />
                ))}
                {sidebar.uncategorized.feeds.length > 0 && (
                    <CategoryItem
                        name="Uncategorized"
                        href={uncategorized()}
                        group={sidebar.uncategorized}
                    />
                )}
            </SidebarMenu>
        </SidebarGroup>
    );
}
