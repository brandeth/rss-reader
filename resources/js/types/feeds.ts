export type FeedHealth = 'pending' | 'healthy' | 'quiet' | 'error' | 'dead';

export type SidebarFeed = {
    id: number;
    title: string;
    iconUrl: string;
    health: FeedHealth;
    unreadCount: number;
};

export type SidebarGroupData = {
    unreadCount: number;
    feeds: SidebarFeed[];
};

export type SidebarCategory = SidebarGroupData & {
    id: number;
    name: string;
};

export type SidebarData = {
    unreadCount: number;
    problemCount: number;
    categories: SidebarCategory[];
    uncategorized: SidebarGroupData;
};

export type CategoryOption = {
    id: number;
    name: string;
};

export type FeedDetails = {
    id: number;
    title: string;
    customTitle: string | null;
    originalTitle: string | null;
    categoryId: number | null;
    description: string | null;
    feedUrl: string;
    siteUrl: string | null;
    iconUrl: string;
    health: FeedHealth;
    problem: string | null;
    lastUpdatedAt: string | null;
    latestItemAt: string | null;
};

export type FeedItem = {
    id: number;
    url: string | null;
    title: string;
    summary: string | null;
    date: string;
    hasDate: boolean;
    isRead: boolean;
    source: { id: number; title: string; iconUrl: string };
    category: string | null;
};

export type ItemScope = {
    type: 'all' | 'category' | 'uncategorized' | 'feed';
    id: number | null;
};

export type ItemsPageProps = {
    title: string;
    scope: ItemScope;
    filter: 'all' | 'unread';
    followsFeeds: boolean;
    isFetching: boolean;
    latestItemId: number;
    newItemCount?: number;
    unreadCount: number;
    items: { data: FeedItem[] };
    feed?: FeedDetails;
};
