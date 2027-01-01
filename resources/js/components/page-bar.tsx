import { Link } from '@inertiajs/react';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

/**
 * The tabs and actions of a list. They stay at the top while the list scrolls, together with the title once the page has scrolled past it. Phones have the count below the title, so that long titles fit.
 */
export function PageBar({
    title,
    icon,
    count,
    children,
}: {
    title: string;
    icon?: ReactNode;
    /** Only shown when the sidebar, which has the same number, is out of view. */
    count?: number;
    children: ReactNode;
}) {
    const start = useRef<HTMLDivElement>(null);
    const [isStuck, setIsStuck] = useState(false);
    const { state, isMobile } = useSidebar();
    const isSidebarHidden = isMobile || state === 'collapsed';

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) =>
            setIsStuck(
                !entry.isIntersecting && entry.boundingClientRect.top < 0,
            ),
        );
        observer.observe(start.current!);

        return () => observer.disconnect();
    }, []);

    const backToTop = () => {
        window.scrollTo({ top: 0 });
        document.getElementById('main-content')?.focus({ preventScroll: true });
    };

    return (
        <>
            <div ref={start} data-page-bar-start className="-mb-px h-px" />
            <div
                data-page-bar
                className={cn(
                    'sticky top-0 z-20 border-b bg-background transition-shadow',
                    isStuck && 'shadow-md',
                )}
            >
                <div className="@container mx-auto max-w-page px-4 md:px-6">
                    <div className="flex h-16 items-center gap-3 md:gap-4">
                        {isStuck && (
                            <div className="relative min-w-0 animate-in fade-in motion-reduce:animate-none md:flex md:items-center md:gap-4">
                                {icon}
                                <button
                                    type="button"
                                    onClick={backToTop}
                                    className="block max-w-full min-w-0 rounded-sm font-display hover:underline max-md:text-[1.125rem] max-md:leading-tight max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-1 md:text-xl md:pointer-coarse:min-h-11"
                                >
                                    <span className="block truncate">
                                        {title}
                                    </span>
                                    <span className="sr-only">
                                        , back to top
                                    </span>
                                </button>
                                {isSidebarHidden && Boolean(count) && (
                                    <span className="block shrink-0 text-sm max-md:text-muted-foreground md:rounded-full md:bg-selected md:px-2.5 md:py-0.5 md:font-medium md:text-selected-foreground">
                                        {count!.toLocaleString('en')}
                                        <span className="md:sr-only">
                                            {' '}
                                            unread
                                        </span>
                                    </span>
                                )}
                                <span
                                    aria-hidden="true"
                                    className="h-6 w-px shrink-0 bg-border max-md:hidden"
                                />
                            </div>
                        )}
                        {children}
                    </div>
                </div>
            </div>
        </>
    );
}

type Tab = {
    label: string;
    href: ComponentProps<typeof Link>['href'];
    isCurrent: boolean;
};

/** A list below the bar starts at its first article again, without moving the bar. */
function scrollToStart() {
    const top =
        document.querySelector('[data-page-bar-start]')?.getBoundingClientRect()
            .top ?? 0;

    if (top < 0) {
        window.scrollBy({ top: Math.ceil(top) });
    }
}

export function PageTabs({
    label,
    tabs,
    ...props
}: { label: string; tabs: Tab[] } & Pick<
    ComponentProps<typeof Link>,
    'prefetch'
>) {
    return (
        <nav aria-label={label} className="flex shrink-0 self-stretch">
            {tabs.map((tab) => (
                <Link
                    key={tab.label}
                    href={tab.href}
                    preserveScroll
                    onSuccess={scrollToStart}
                    aria-current={tab.isCurrent ? 'true' : undefined}
                    className="-mb-px flex items-center border-y-3 border-transparent px-3 text-sm font-medium text-muted-foreground -outline-offset-4! hover:text-foreground aria-[current=true]:border-b-primary aria-[current=true]:font-semibold aria-[current=true]:text-selected-foreground aria-[current=true]:shadow-none! md:px-4 md:text-base"
                    {...props}
                >
                    {tab.label}
                </Link>
            ))}
        </nav>
    );
}
