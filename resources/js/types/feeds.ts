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
    nextCheckAt: string | null;
    latestItemAt: string | null;
};

export type FeedItem = {
    id: number;
    url: string | null;
    title: string;
    summary: string | null;
    date: string;
    hasDate: boolean;
    hasContent: boolean;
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

export type Article = {
    id: number;
    url: string | null;
    title: string;
    author: string | null;
    summary: string | null;
    /** Sanitized HTML, or null when the feed only shares a preview. */
    content: string | null;
    date: string;
    hasDate: boolean;
    source: FeedItem['source'];
};

export type ArticleLink = { id: number; title: string };

export type ReaderPageProps = {
    article: Article;
    isRead: boolean;
    list: ItemScope & {
        filter: ItemsPageProps['filter'];
        title: string;
        url: string;
    };
    previous: ArticleLink | null;
    next: ArticleLink | null;
};

export type PreviewArticle = {
    id: number;
    title: string;
    summary: string | null;
    source: string;
    category: string;
    date: string;
};

export type StarterCategory = {
    name: string;
    feeds: string[];
};
