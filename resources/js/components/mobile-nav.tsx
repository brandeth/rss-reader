import { Link } from '@inertiajs/react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { mainNavItems } from '@/lib/navigation';

export function MobileNav() {
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-20 border-t bg-sidebar md:hidden"
        >
            <ul className="grid grid-cols-4">
                {mainNavItems.map((item) => (
                    <li key={item.title}>
                        <Link
                            href={item.href}
                            prefetch
                            aria-current={
                                isCurrentUrl(item.href) ? 'page' : undefined
                            }
                            className="flex min-h-14 flex-col items-center justify-center gap-1 text-xs text-muted-foreground -outline-offset-2! aria-[current=page]:bg-selected aria-[current=page]:font-medium aria-[current=page]:text-selected-foreground"
                        >
                            {item.icon && (
                                <item.icon
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            )}
                            {item.title}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
