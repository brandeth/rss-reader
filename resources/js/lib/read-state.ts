import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { store as storeReadBatch } from '@/actions/App/Http/Controllers/ReadBatchController';
import { read, unread } from '@/routes/items';
import type {
    DigestSection,
    FeedItem,
    ItemScope,
    ReaderPageProps,
    SidebarData,
    SidebarGroupData,
} from '@/types';

/** The parts of a page that show the state of items. The items are in one list or, in the digest, in sections. */
export type PageProps = {
    unreadCount?: number;
    items?: { data: FeedItem[] };
    sections?: DigestSection[];
    sidebar: SidebarData | null;
};

type ItemState = Partial<Pick<FeedItem, 'isRead' | 'isSaved'>>;

export function changeItems(
    props: PageProps,
    change: (item: FeedItem) => ItemState,
): Pick<PageProps, 'items' | 'sections'> {
    return {
        ...(props.items && {
            items: {
                ...props.items,
                data: props.items.data.map((item) => ({
                    ...item,
                    ...change(item),
                })),
            },
        }),
        ...(props.sections && {
            sections: props.sections.map((section) => ({
                ...section,
                items: section.items.map((item) => ({
                    ...item,
                    ...change(item),
                })),
            })),
        }),
    };
}

function changeGroup<TGroup extends SidebarGroupData>(
    group: TGroup,
    feedId: number,
    change: number,
): TGroup {
    if (!group.feeds.some((feed) => feed.id === feedId)) {
        return group;
    }

    return {
        ...group,
        unreadCount: group.unreadCount + change,
        feeds: group.feeds.map((feed) =>
            feed.id === feedId
                ? { ...feed, unreadCount: feed.unreadCount + change }
                : feed,
        ),
    };
}

/** What changed in the reader, which the list does not know about when someone goes back to it. */
const changedInReader = new Map<number, ItemState>();

export function rememberChange(id: number, state: ItemState): void {
    changedInReader.set(id, { ...changedInReader.get(id), ...state });
}

let openedList: string | null = null;
let openedItemId: number | null = null;

/**
 * Remember where an article was opened, to return there later.
 */
export function openInReader(item: FeedItem): void {
    openedList = window.location.pathname + window.location.search;
    openedItemId = item.id;
    setItemRead(item, true);
}

export function isOpenedFromList(): boolean {
    return openedList !== null;
}

/**
 * Go back to the list as it was, with the articles that were loaded and the scroll position.
 */
export function returnToList(url: string): boolean {
    if (openedList !== url) {
        return false;
    }

    window.history.back();

    return true;
}

/**
 * Bring a list up to date after going back to it. Returns the item that was opened from it.
 */
export function restoreList(): number | null {
    const itemId = openedItemId;
    openedList = null;
    openedItemId = null;

    if (changedInReader.size > 0) {
        const changes = new Map(changedInReader);
        changedInReader.clear();

        router.replace<PageProps>({
            preserveScroll: true,
            preserveState: true,
            props: (props) => ({
                ...props,
                ...changeItems(props, (item) => changes.get(item.id) ?? {}),
            }),
        });
        router.reload({ only: ['sidebar', 'unreadCount'] });
    }

    return itemId;
}

/**
 * Mark the article in the reader as read or unread.
 */
export function setArticleRead(id: number, isRead: boolean): void {
    const fail = () => {
        toast.error('The article could not be updated. Try again.');

        return false;
    };

    router
        .optimistic<ReaderPageProps>(() => ({ isRead }))
        .visit(isRead ? read(id) : unread(id), {
            async: true,
            showProgress: false,
            preserveScroll: true,
            preserveState: true,
            only: ['sidebar', 'isRead'],
            onSuccess: () => rememberChange(id, { isRead }),
            onHttpException: fail,
            onNetworkError: fail,
        });
}

/**
 * Show an item as read or unread before the server has confirmed it.
 */
function showItemAs(item: FeedItem, isRead: boolean): void {
    const change = isRead ? -1 : 1;

    router.replace<PageProps>({
        preserveScroll: true,
        preserveState: true,
        props: (props) => ({
            ...props,
            ...changeItems(props, (other) =>
                other.id === item.id ? { isRead } : {},
            ),
            ...(props.unreadCount !== undefined && {
                unreadCount: props.unreadCount + change,
            }),
            sidebar: props.sidebar && {
                ...props.sidebar,
                unreadCount: props.sidebar.unreadCount + change,
                categories: props.sidebar.categories.map((category) =>
                    changeGroup(category, item.source.id, change),
                ),
                uncategorized: changeGroup(
                    props.sidebar.uncategorized,
                    item.source.id,
                    change,
                ),
            },
        }),
    });
}

export function setItemRead(item: FeedItem, isRead: boolean): void {
    if (item.isRead === isRead) {
        return;
    }

    const undo = () => {
        showItemAs(item, !isRead);
        toast.error('The article could not be updated. Try again.');

        return false;
    };

    showItemAs(item, isRead);

    // Only the counts are requested, so that the list keeps the pages that were loaded.
    router.visit(isRead ? read(item.id) : unread(item.id), {
        async: true,
        showProgress: false,
        preserveScroll: true,
        preserveState: true,
        only: ['sidebar', 'unreadCount'],
        onHttpException: undo,
        onNetworkError: undo,
    });
}

/**
 * Mark everything in a view as read, up to the newest item that was available when it was opened.
 */
export function markAllAsRead(scope: ItemScope, latestItemId: number): void {
    router.post(
        storeReadBatch.url(),
        { ...scope, through: latestItemId },
        {
            preserveScroll: true,
            preserveState: true,
            only: ['sidebar', 'unreadCount'],
            onSuccess: () =>
                router.replace<PageProps>({
                    preserveScroll: true,
                    preserveState: true,
                    props: (props) => ({
                        ...props,
                        ...changeItems(props, () => ({ isRead: true })),
                    }),
                }),
        },
    );
}

/**
 * Make the articles unread again that were marked as read together.
 *
 * The list keeps the pages that were loaded. Another page than the one where they were marked may miss some of
 * these articles, so it is loaded again.
 */
export function undoMarkAllAsRead(undoUrl: string, listUrl: string): void {
    const shownIds =
        window.location.href === listUrl
            ? [...document.querySelectorAll<HTMLElement>('[data-item]')].map(
                  (row) => Number(row.dataset.item),
              )
            : [];

    const fail = () => {
        toast.error('The articles could not be marked as unread.', {
            duration: 10000,
            action: {
                label: 'Try again',
                onClick: (event) => {
                    event.currentTarget.blur();
                    undoMarkAllAsRead(undoUrl, listUrl);
                },
            },
        });

        return false;
    };

    router.delete(undoUrl, {
        data: { items: shownIds },
        preserveScroll: true,
        only: shownIds.length > 0 ? ['sidebar', 'unreadCount'] : [],
        onSuccess: (page) => {
            const unreadIds = new Set(page.flash.unreadItemIds as number[]);

            if (unreadIds.size > 0) {
                router.replace<PageProps>({
                    preserveScroll: true,
                    preserveState: true,
                    props: (props) => ({
                        ...props,
                        ...changeItems(props, (item) =>
                            unreadIds.has(item.id) ? { isRead: false } : {},
                        ),
                    }),
                });
            }
        },
        onHttpException: fail,
        onNetworkError: fail,
    });
}
