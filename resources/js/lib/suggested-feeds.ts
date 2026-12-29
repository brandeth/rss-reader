import { addressHost } from '@/lib/address';
import { simplify } from '@/lib/commands';
import type { SuggestedFeed, Topic } from '@/types';

export type TopicMatch = Topic & {
    /** How many feeds the topic has, including the ones that are left out. */
    total: number;
};

/**
 * Get the topics with the feeds that contain every word of a search, or that belong to the website at an address.
 * Topics without any are left out.
 */
export function findSuggestedFeeds(
    topics: Topic[],
    {
        text = '',
        topic: topicName = null,
        hidden = new Set(),
    }: {
        text?: string;
        topic?: string | null;
        /** The addresses of the feeds to leave out. */
        hidden?: ReadonlySet<string>;
    },
): TopicMatch[] {
    const words = simplify(text.trim()).split(/\s+/);
    const host = addressHost(text);

    return topics
        .filter((topic) => topicName === null || topic.name === topicName)
        .map((topic) => ({
            ...topic,
            total: topic.feeds.length,
            feeds: topic.feeds.filter((feed) => {
                const about = simplify(
                    `${feed.title} ${feed.description} ${topic.name}`,
                );

                return (
                    !hidden.has(feed.url) &&
                    (words.every((word) => about.includes(word)) ||
                        (host !== null &&
                            [feed.siteUrl, feed.url].some(
                                (url) => addressHost(url) === host,
                            )))
                );
            }),
        }))
        .filter((topic) => topic.feeds.length > 0);
}

/**
 * Get the addresses of the feeds that the reader follows.
 */
export function followedUrls(topics: Topic[]): Set<string> {
    return new Set(
        topics
            .flatMap((topic): SuggestedFeed[] => topic.feeds)
            .filter((feed) => feed.subscriptionId !== null)
            .map((feed) => feed.url),
    );
}

/**
 * Get one or two letters for a feed without an icon. Small words such as "for" do not count.
 */
export function initials(title: string): string {
    const words = title
        .split(/\s+/)
        .filter((word) => /^[\p{L}\p{N}]/u.test(word));
    const names = words.filter((word) => /^[\p{Lu}\p{N}]/u.test(word));
    const [first = '', ...others] = names.length > 0 ? names : words;

    return `${first.charAt(0)}${others.at(-1)?.charAt(0) ?? ''}`.toUpperCase();
}
