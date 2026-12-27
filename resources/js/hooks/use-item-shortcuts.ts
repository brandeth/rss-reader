import { useRef } from 'react';
import type { RefObject } from 'react';
import { useShortcuts } from '@/hooks/use-shortcuts';
import {
    findRows,
    findSelectedRow,
    isOnScreen,
    selectRow,
} from '@/lib/item-rows';
import { setItemRead } from '@/lib/read-state';
import { setItemSaved } from '@/lib/saved-state';
import type { FeedItem } from '@/types';

/**
 * Move through a list of articles and use the selected one with the keyboard.
 */
export function useItemShortcuts(
    list: RefObject<HTMLElement | null>,
    items: FeedItem[],
) {
    const lastRow = useRef<HTMLElement | null>(null);

    const move = (step: 1 | -1) => {
        const rows = findRows(list.current);
        const last =
            lastRow.current && isOnScreen(lastRow.current)
                ? rows.indexOf(lastRow.current)
                : -1;
        const selected = findSelectedRow(list.current);
        const index = selected ? rows.indexOf(selected) : last;
        // Without a selection, start with what someone is looking at.
        const row =
            index === -1
                ? (rows.find(isOnScreen) ?? rows[0])
                : rows[index + step];

        if (row) {
            lastRow.current = row;
            selectRow(row);
        } else if (step === 1) {
            list.current
                ?.querySelector<HTMLElement>('[data-load-more]')
                ?.click();
        }
    };

    /** Follow the first of these links that the selected article has. */
    const follow = (...selectors: string[]) => {
        const row = findSelectedRow(list.current);
        const link = selectors
            .map((selector) => row?.querySelector<HTMLElement>(selector))
            .find(Boolean);
        link?.click();

        return Boolean(link);
    };

    const change = (action: (item: FeedItem) => void) => {
        const id = Number(findSelectedRow(list.current)?.dataset.item);
        const item = items.find((other) => other.id === id);

        if (item) {
            action(item);
        }
    };

    const open = () => follow('[data-read-link]', '[data-item-link]');

    useShortcuts({
        j: () => move(1),
        k: () => move(-1),
        o: open,
        // A link or button inside the article already has its own use for Enter.
        Enter: () =>
            document.activeElement === findSelectedRow(list.current) && open(),
        v: () => follow('[data-item-link]'),
        s: () => change((item) => setItemSaved(item, !item.isSaved)),
        m: () => change((item) => setItemRead(item, !item.isRead)),
    });
}
