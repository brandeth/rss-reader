import { router } from '@inertiajs/react';
import { useEffect } from 'react';

/**
 * Regularly ask how many items arrived since the page was opened, without
 * changing the list that someone may be reading.
 */
export function useNewItems(latestItemId: number, isExpectingItems: boolean) {
    useEffect(() => {
        const interval = window.setInterval(
            () => {
                if (document.hidden) {
                    return;
                }

                router.reload({
                    only: [
                        'newItemCount',
                        'isFetching',
                        'lastUpdatedAt',
                        'sidebar',
                    ],
                    data: { after: latestItemId },
                    preserveUrl: true,
                    showProgress: false,
                });
            },
            isExpectingItems ? 5000 : 60000,
        );

        return () => window.clearInterval(interval);
    }, [latestItemId, isExpectingItems]);
}
