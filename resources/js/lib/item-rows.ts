/** The rows of a list of articles. The row that has focus, or has it inside, is the selected one. */
const ROW = '[data-item]';

export function findRows(list: HTMLElement | null): HTMLElement[] {
    return [...(list?.querySelectorAll<HTMLElement>(ROW) ?? [])];
}

export function findSelectedRow(list: HTMLElement | null): HTMLElement | null {
    const row = document.activeElement?.closest<HTMLElement>(ROW) ?? null;

    return list?.contains(row) ? row : null;
}

export function selectRow(row: HTMLElement): void {
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'nearest' });
}

/** Rows can be on the screen and still be behind the bar above the list. */
export function isOnScreen(row: HTMLElement): boolean {
    const { top } = row.getBoundingClientRect();
    const bar = document.querySelector('[data-page-bar], [data-search-bar]');
    // Larger screens have a search bar that scrolls away.
    const start = Math.max(0, bar?.getBoundingClientRect().bottom ?? 0);

    return top >= Math.floor(start) && top < window.innerHeight;
}
