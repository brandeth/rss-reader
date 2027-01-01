import { Link } from '@inertiajs/react';
import { Rss } from 'lucide-react';
import { FeedsPanel } from '@/components/feeds-panel';
import { useSidebar } from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { mobileNavItems } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { discover } from '@/routes';
import { index as manageFeeds } from '@/routes/subscriptions';
import type { NavItem } from '@/types';

const itemClassName =
    'flex min-h-14 w-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground -outline-offset-2! aria-[current]:bg-selected aria-[current]:font-medium aria-[current]:text-selected-foreground aria-[current]:shadow-[inset_0_3px_0_0_currentColor]!';

const middle = mobileNavItems.length / 2;

/**
 * The menu at the bottom of phones. Feeds opens a panel with what larger screens have in the sidebar.
 */
export function MobileNav() {
    const { openMobile } = useSidebar();

    return (
        <>
            {/* This dims the page behind the panel, but not the menu. */}
            <div
                aria-hidden="true"
                className={cn(
                    'fixed inset-0 z-30 touch-none bg-black/70 transition-opacity duration-300 md:hidden',
                    !openMobile && 'pointer-events-none opacity-0',
                )}
            />
            <nav
                aria-label="Main"
                className="fixed inset-x-0 bottom-0 z-40 md:hidden"
            >
                <ul className="grid grid-cols-5 border-t bg-sidebar">
                    {mobileNavItems.slice(0, middle).map((item) => (
                        <MobileNavLink key={item.title} item={item} />
                    ))}
                    <li>
                        <FeedsButton />
                    </li>
                    {mobileNavItems.slice(middle).map((item) => (
                        <MobileNavLink key={item.title} item={item} />
                    ))}
                </ul>
            </nav>
        </>
    );
}

function MobileNavLink({ item }: { item: NavItem }) {
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <li>
            <Link
                href={item.href}
                prefetch
                aria-current={isCurrentUrl(item.href) ? 'page' : undefined}
                className={itemClassName}
            >
                {item.icon && (
                    <item.icon aria-hidden="true" className="size-5" />
                )}
                {item.title}
            </Link>
        </li>
    );
}

function FeedsButton() {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const isCurrent =
        isCurrentOrParentUrl(manageFeeds()) ||
        isCurrentOrParentUrl('/categories') ||
        isCurrentUrl(discover());

    return (
        <FeedsPanel
            trigger={
                <button
                    type="button"
                    aria-current={isCurrent ? 'true' : undefined}
                    className={cn(
                        itemClassName,
                        'data-[state=open]:text-selected-foreground',
                    )}
                >
                    <Rss aria-hidden="true" className="size-5" />
                    Feeds
                </button>
            }
        />
    );
}
