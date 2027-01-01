import { useHttp } from '@inertiajs/react';
import { useState } from 'react';
import { addressHost } from '@/lib/address';
import { lookup } from '@/routes/discover';
import type { FoundFeed } from '@/types';

/** The longest address the server accepts. */
export const MAX_ADDRESS_LENGTH = 768;

/**
 * Looks for the feed of a website, without following it.
 */
export function useFeedLookup() {
    const request = useHttp<{ url: string }, { feed: FoundFeed }>({ url: '' });
    const [found, setFound] = useState<FoundFeed | null>(null);

    const setText = (value: string) => {
        request.cancel();
        request.clearErrors();
        request.setData('url', value);
        setFound(null);
    };

    const find = () => {
        if (request.processing) {
            return;
        }

        setFound(null);
        request.clearErrors();
        request
            .post(lookup.url(), {
                onSuccess: ({ feed }) => setFound(feed),
                onHttpException: ({ status }) =>
                    request.setError(
                        'url',
                        status === 429
                            ? 'You looked for many feeds in a short time. Wait a minute, then try again.'
                            : 'Something went wrong. Reload the page and try again.',
                    ),
                onNetworkError: () =>
                    request.setError(
                        'url',
                        'Cove could not be reached. Check your connection and try again.',
                    ),
            })
            // The callbacks above explain every problem, and a search that was cancelled needs no message.
            .catch(() => {});
    };

    return {
        text: request.data.url,
        /** The name of the website, when the text looks like an address. */
        host: addressHost(request.data.url),
        found,
        error: request.errors.url,
        isLooking: request.processing,
        setText,
        find,
    };
}
