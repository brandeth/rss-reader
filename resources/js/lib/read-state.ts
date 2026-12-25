import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { store as storeReadBatch } from '@/actions/App/Http/Controllers/ReadBatchController';
import { read, unread } from '@/routes/items';
import type {
    FeedItem,
    ItemScope,
    ItemsPageProps,
    SidebarData,
    SidebarGroupData,
} from '@/types';

type PageProps = ItemsPageProps & { sidebar: SidebarData | null };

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
            unreadCount: props.unreadCount + change,
            items: {
                ...props.items,
                data: props.items.data.map((other) =>
                    other.id === item.id ? { ...other, isRead } : other,
                ),
            },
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
                        items: {
                            ...props.items,
                            data: props.items.data.map((item) => ({
                                ...item,
                                isRead: true,
                            })),
                        },
                    }),
                }),
        },
    );
}
