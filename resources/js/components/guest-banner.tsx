import { Link, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { register } from '@/routes';

const cookieName = 'closed_guest_message';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

function isDismissedBy(guestId: number): boolean {
    return document.cookie.split('; ').includes(`${cookieName}=${guestId}`);
}

function dismiss(guestId: number): void {
    // The server reads this cookie, so that the message is not on the page after a refresh.
    document.cookie = `${cookieName}=${guestId};path=/;SameSite=Lax`;
    listeners.forEach((listener) => listener());

    // The button is gone, so keyboard users continue at the start of the page.
    document.getElementById('main-content')?.focus();
}

/**
 * Tell guests what signing up is for, in fewer words when there is little room. It stays away for the rest of the session once it is dismissed.
 */
export function GuestBanner() {
    const { user, guestLifetime, hasClosedGuestMessage } = usePage().props.auth;
    const isDismissed = useSyncExternalStore(
        subscribe,
        () => isDismissedBy(user.id),
        () => hasClosedGuestMessage,
    );

    if (!guestLifetime || isDismissed) {
        return null;
    }

    return (
        <section
            aria-label="Guest session"
            className="mx-auto w-full max-w-page px-4 pt-4 pb-1.5 md:px-6"
        >
            <div className="@container rounded-lg bg-notice text-sm">
                <div className="flex items-center gap-1 py-1.5 pr-1.5 pl-4">
                    <p className="min-w-0 flex-1 text-balance @3xl:hidden">
                        Your feeds are deleted after {guestLifetime} without
                        activity.
                    </p>
                    <Button
                        variant="link"
                        size="sm"
                        asChild
                        className="shrink-0 underline @3xl:hidden"
                    >
                        <Link href={register()} prefetch>
                            Sign up
                        </Link>
                    </Button>
                    <div className="hidden flex-1 items-center gap-4 @3xl:flex">
                        <p>
                            Guest sessions are deleted after {guestLifetime}{' '}
                            without activity. Sign up to keep your feeds and
                            progress.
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
                </div>
            </div>
        </section>
    );
}
