import { useEffect } from 'react';
import type { RefObject } from 'react';
import { restoreList } from '@/lib/read-state';

/**
 * Someone who comes back from the reader continues at the article they opened.
 */
export function useReturnToItem(list: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const itemId = restoreList();

        if (itemId !== null) {
            list.current
                ?.querySelector<HTMLElement>(`[data-item="${itemId}"]`)
                ?.focus({ preventScroll: true });
        }
    }, [list]);
}
