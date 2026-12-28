export type HeaderVisibility = 'top' | 'shown' | 'hidden';

/** Small movements, such as a finger that rests on the screen, do not count as scrolling. */
const smallestMovement = 6;

/** The header stays in view until the page has moved this far, about its own height. */
const hideAfter = 96;

/**
 * Hide the header while scrolling down and show it again while scrolling up.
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

    return current < previous || current < hideAfter ? 'shown' : 'hidden';
}
