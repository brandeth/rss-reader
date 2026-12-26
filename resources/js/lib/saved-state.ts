import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { changeItems, rememberChange } from '@/lib/read-state';
import type { PageProps } from '@/lib/read-state';
import { save, unsave } from '@/routes/items';
import type { FeedItem, ReaderPageProps } from '@/types';

function reportFailure(): void {
    toast.error('The article could not be updated. Try again.');
}

/**
 * Show an item as saved or not before the server has confirmed it. An item that is removed stays in the list
 * of saved items until the next visit, so that a mistake can be corrected.
 */
function showItemAs(item: FeedItem, isSaved: boolean): void {
    router.replace<PageProps>({
        preserveScroll: true,
        preserveState: true,
        props: (props) => ({
            ...props,
            ...changeItems(props, (other) =>
                other.id === item.id ? { isSaved } : {},
            ),
            sidebar: props.sidebar && {
                ...props.sidebar,
                savedCount: props.sidebar.savedCount + (isSaved ? 1 : -1),
            },
        }),
    });
}

export function setItemSaved(item: FeedItem, isSaved: boolean): void {
    const undo = () => {
        showItemAs(item, !isSaved);
        reportFailure();

        return false;
    };

    showItemAs(item, isSaved);

    // Only the count is requested, so that the list keeps the pages that were loaded.
    router.visit(isSaved ? save(item.id) : unsave(item.id), {
        async: true,
        showProgress: false,
        preserveScroll: true,
        preserveState: true,
        only: ['sidebar'],
        // The list of saved items may have been prefetched before this change.
        onSuccess: () => router.flushAll(),
        onHttpException: undo,
        onNetworkError: undo,
    });
}

/**
 * Save the article in the reader, or remove it from the saved items.
 */
export function setArticleSaved(id: number, isSaved: boolean): void {
    const fail = () => {
        reportFailure();

        return false;
    };

    router
        .optimistic<ReaderPageProps>(() => ({ isSaved }))
        .visit(isSaved ? save(id) : unsave(id), {
            async: true,
            showProgress: false,
            preserveScroll: true,
            preserveState: true,
            only: ['sidebar', 'isSaved'],
            onSuccess: () => {
                rememberChange(id, { isSaved });
                router.flushAll();
            },
            onHttpException: fail,
            onNetworkError: fail,
        });
}
