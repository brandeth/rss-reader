const MAX_SEARCHES = 5;

/** What one person searched for on this device, the latest first. */
type RecentSearches = { userId: number; searches: string[] };

/**
 * Read the stored searches. Those of someone else who used this device are left out.
 */
export function parseRecentSearches(
    stored: string | null,
    userId: number,
): string[] {
    try {
        const value = JSON.parse(stored ?? 'null') as RecentSearches | null;

        return value?.userId === userId && Array.isArray(value.searches)
            ? value.searches
                  .filter((search) => typeof search === 'string')
                  .slice(0, MAX_SEARCHES)
            : [];
    } catch {
        return [];
    }
}

/**
 * Put a search first. The same words in other capitals are the same search.
 */
export function addRecentSearch(searches: string[], search: string): string[] {
    const isSame = (other: string) =>
        other.toLowerCase() === search.toLowerCase();

    return [search, ...searches.filter((other) => !isSame(other))].slice(
        0,
        MAX_SEARCHES,
    );
}
