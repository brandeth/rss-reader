import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/**
 * Announces the page title after a client-side visit, which screen readers
 * would otherwise not report because the document never reloads.
 */
export function RouteAnnouncer() {
    const [message, setMessage] = useState('');

    useEffect(() => {
        let currentPath = window.location.pathname;
        let timeout: number | undefined;

        const removeListener = router.on('navigate', () => {
            if (window.location.pathname === currentPath) {
                return;
            }

            currentPath = window.location.pathname;
            window.clearTimeout(timeout);

            // Wait for the new page's <Head> to update the document title.
            timeout = window.setTimeout(() => setMessage(document.title), 100);
        });

        return () => {
            removeListener();
            window.clearTimeout(timeout);
        };
    }, []);

    return (
        <div role="status" className="sr-only">
            {message}
        </div>
    );
}
