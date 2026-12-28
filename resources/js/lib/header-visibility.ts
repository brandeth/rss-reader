/** At the top, the header is part of the page and scrolls away with it. */
export type HeaderVisibility = 'top' | 'shown' | 'hidden';

/** Small movements, such as a finger that rests on the screen, do not count as scrolling. */
const smallestMovement = 6;

/** The header is out of view when the page has moved this far, a little more than its own height. */
const topHeight = 96;

/**
 * Leave the header behind while scrolling down and show it again while scrolling up.
 * Returns null when the page did not move enough to decide.
 */
export function headerVisibility(
    previous: number,
    current: number,
): HeaderVisibility | null {
    if (current <= 0) {
        return 'top';
    }

    if (Math.abs(current - previous) < smallestMovement) {
        return null;
    }

    if (current < previous) {
        return 'shown';
    }

    return current < topHeight ? 'top' : 'hidden';
}
