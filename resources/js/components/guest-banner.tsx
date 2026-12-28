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
            className="mx-4 mt-4 flex max-w-[calc(var(--container-page)-3rem)] items-start gap-2 rounded-lg bg-notice py-1.5 pr-1.5 pl-4 text-sm md:mx-6"
        >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 py-0.5">
                <p>
                    Guest sessions are deleted after {guestLifetime} without
                    activity. Sign up to keep your feeds and progress.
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
