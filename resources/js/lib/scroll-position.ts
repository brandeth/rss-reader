import { router } from '@inertiajs/react';

/**
 * Opening the current address again starts at the top, but browsers keep the history entry with the old
 * scroll position. Inertia only replaces it after scrolling, so going back to the page would jump there.
 */
export function forgetOldScrollPosition(): void {
    if (typeof window === 'undefined') {
        return;
    }

    const [navigation] = performance.getEntriesByType('navigation');

    // After a reload or going back, Inertia restores the position.
    if (
        !(navigation instanceof PerformanceNavigationTiming) ||
        navigation.type !== 'navigate'
    ) {
        return;
    }

    const removeListener = router.on('navigate', () => {
        removeListener();
        // Inertia saves the position when it notices scrolling.
        window.dispatchEvent(new Event('scroll'));
    });
}
