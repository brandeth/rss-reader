export type FeedHealth = 'pending' | 'healthy' | 'quiet' | 'error' | 'dead';

export type SidebarFeed = {
    id: number;
    title: string;
    iconUrl: string | null;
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
    savedCount: number;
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
    iconUrl: string | null;
    health: FeedHealth;
    problem: string | null;
    lastUpdatedAt: string | null;
    nextCheckAt: string | null;
    /** How many of its articles the reader saved. */
    savedCount: number;
    latestItemAt: string | null;
};

/** A feed in an imported file that cannot be used. */
export type InvalidFeed = {
    url: string;
    title: string | null;
    problem: string;
};

/** A feed in a file that is about to be imported. */
export type ListedFeed = Omit<InvalidFeed, 'problem'> & {
    problem: string | null;
    category: string | null;
    /** How often the feed is in the file. */
    copies: number;
    isFollowed: boolean;
};

/** Minutes between automatic checks. Without any, feeds are only checked on request. */
export type RefreshInterval = 15 | 30 | 60 | 0;

export type ItemLayout = 'list' | 'cards' | 'compact';

export type FeedItem = {
    id: number;
    url: string | null;
    title: string;
    summary: string | null;
    imageUrl: string | null;
    date: string;
    hasDate: boolean;
    hasContent: boolean;
    isRead: boolean;
    isSaved: boolean;
    /** Only set in the list of saved articles. */
    savedAt?: string;
    source: { id: number; title: string; iconUrl: string | null };
    category: string | null;
};

export type ItemScope = {
    type: 'all' | 'category' | 'uncategorized' | 'feed';
    id: number | null;
};

/** Tells the reader which list an article was opened from. */
export type ListQuery = {
    list: ItemScope['type'] | 'digest' | 'saved' | 'search';
    id?: number;
    /** What a search looks through, if not everything. The id belongs to this list. */
    in?: ItemScope['type'];
    filter?: 'unread';
    period?: DigestPeriod | SearchPeriod;
    sort?: SavedSort;
    search?: string;
};

export type ItemsPageProps = {
    title: string;
    scope: ItemScope;
    filter: 'all' | 'unread';
    followsFeeds: boolean;
    isFetching: boolean;
    /** When one of the feeds was last checked with success. */
    lastUpdatedAt: string | null;
    latestItemId: number;
    newItemCount?: number;
    unreadCount: number;
    items: { data: FeedItem[] };
    feed?: FeedDetails;
};

export type SavedSort = 'saved' | 'published';

export type SavedPageProps = {
    sort: SavedSort;
    search: string;
    /** How many saved articles match the search. */
    total: number;
    items: { data: FeedItem[] };
};

export type SearchPeriod = 'day' | 'week' | 'month' | 'year';

export type SearchPageProps = {
    search: string;
    scope: ItemScope;
    period: SearchPeriod | null;
    /** How many articles match the search. */
    total: number;
    items: { data: FeedItem[] };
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
    isSaved: boolean;
    list: {
        type: ListQuery['list'];
        id: number | null;
        in?: ItemScope['type'];
        filter: ItemsPageProps['filter'];
        period?: DigestPeriod | SearchPeriod | null;
        sort?: SavedSort;
        search?: string;
        title: string;
        url: string;
    };
    previous: ArticleLink | null;
    next: ArticleLink | null;
};

export type DigestPeriod = 'day' | 'week';

export type DigestItem = FeedItem & { reason: string };

export type DigestSection = {
    /** Empty for feeds without a category. */
    id: number | null;
    name: string;
    /** How many articles were published, including those that were not picked. */
    total: number;
    items: DigestItem[];
};

export type DigestPageProps = {
    period: DigestPeriod;
    followsFeeds: boolean;
    sections: DigestSection[];
};

export type SuggestedFeed = {
    url: string;
    siteUrl: string;
    title: string;
    description: string;
    iconUrl: string | null;
    /** Only set when the reader follows the feed. */
    subscriptionId: number | null;
};

export type Headline = {
    title: string;
    url: string | null;
    date: string | null;
};

/** The feed of an address that someone entered. */
export type FoundFeed = SuggestedFeed & { headlines: Headline[] };

export type Topic = {
    name: string;
    feeds: SuggestedFeed[];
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
