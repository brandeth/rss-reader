import { Link } from '@inertiajs/react';
import { Rss } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { mobileNavItems } from '@/lib/navigation';
import { discover } from '@/routes';
import { index as manageFeeds } from '@/routes/subscriptions';
import type { NavItem } from '@/types';

const itemClassName =
    'flex min-h-14 w-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground -outline-offset-2! aria-[current]:bg-selected aria-[current]:font-medium aria-[current]:text-selected-foreground aria-[current]:shadow-[inset_0_3px_0_0_currentColor]!';

const middle = mobileNavItems.length / 2;

/**
 * The menu at the bottom of phones. Feeds opens the sidebar, which has no other button there.
 */
export function MobileNav() {
    return (
        <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-20 border-t bg-sidebar md:hidden"
        >
            <ul className="grid grid-cols-5">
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
    const { openMobile, toggleSidebar } = useSidebar();
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const isCurrent =
        isCurrentOrParentUrl(manageFeeds()) ||
        isCurrentOrParentUrl('/categories') ||
        isCurrentUrl(discover());

    return (
        <button
            type="button"
            data-sidebar="mobile-trigger"
            aria-haspopup="dialog"
            aria-expanded={openMobile}
            aria-current={isCurrent ? 'true' : undefined}
            onClick={toggleSidebar}
            className={itemClassName}
        >
            <Rss aria-hidden="true" className="size-5" />
            Feeds
        </button>
    );
}
