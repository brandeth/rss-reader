import { Link, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { register } from '@/routes';

const storageKey = 'guest-banner-dismissed';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

function dismiss(guestId: number): void {
    sessionStorage.setItem(storageKey, String(guestId));
    listeners.forEach((listener) => listener());

    // The button is gone, so keyboard users continue at the start of the page.
    document.getElementById('main-content')?.focus();
}

/**
 * Tell guests what signing up is for. It stays away for the rest of the session once it is dismissed.
 */
export function GuestBanner() {
    const { user, guestLifetime } = usePage().props.auth;
    const isDismissed = useSyncExternalStore(
        subscribe,
        () => sessionStorage.getItem(storageKey) === String(user.id),
        () => false,
    );

    if (!guestLifetime || isDismissed) {
        return null;
    }

    return (
        <section
            aria-label="Guest session"
            className="flex items-start gap-2 border-b bg-selected py-2 pr-2 pl-4 text-sm"
        >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 py-1">
                <p className="max-w-content">
                    <span className="font-semibold">
                        You’re browsing as a guest.
                    </span>{' '}
                    Sign up to keep your feeds and reading progress, and use
                    them on any device. Guest sessions are deleted after{' '}
                    {guestLifetime} without activity.
                </p>
                <Button size="sm" asChild>
                    <Link href={register()} prefetch>
                        Sign up
                    </Link>
                </Button>
            </div>
            <Button
                variant="ghost"
                size="icon"
                aria-label="Dismiss guest message"
                onClick={() => dismiss(user.id)}
                className="shrink-0"
            >
                <X aria-hidden="true" />
            </Button>
        </section>
    );
}
