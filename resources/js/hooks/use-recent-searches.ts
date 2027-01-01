import { useSyncExternalStore } from 'react';
import { addRecentSearch, parseRecentSearches } from '@/lib/recent-searches';

const STORAGE_KEY = 'recent-searches';
const listeners = new Set<() => void>();

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const read = (): string | null => localStorage.getItem(STORAGE_KEY);

const notify = (): void => listeners.forEach((listener) => listener());

/**
 * What someone searched for before, which is only kept on this device.
 */
export function useRecentSearches(userId: number) {
    const stored = useSyncExternalStore(subscribe, read, () => null);

    const remember = (search: string): void => {
        const searches = parseRecentSearches(read(), userId);

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                userId,
                searches: addRecentSearch(searches, search),
            }),
        );
        notify();
    };

    const forget = (): void => {
        localStorage.removeItem(STORAGE_KEY);
        notify();
    };

    return {
        recentSearches: parseRecentSearches(stored, userId),
        remember,
        forget,
    };
}
