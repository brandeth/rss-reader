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

export function isOnScreen(row: HTMLElement): boolean {
    const { top } = row.getBoundingClientRect();

    return top >= 0 && top < window.innerHeight;
}
