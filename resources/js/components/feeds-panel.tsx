import { Link, router, usePage } from '@inertiajs/react';
import { Compass, Plus } from 'lucide-react';
import { useEffect } from 'react';
import type { ReactElement } from 'react';
import { NavFeeds } from '@/components/nav-feeds';
import { NavManageFeeds } from '@/components/nav-manage-feeds';
import { NavUser } from '@/components/nav-user';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useSidebar } from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { discover } from '@/routes';
import { create } from '@/routes/subscriptions';

/**
 * What phones have instead of the sidebar. It slides up from behind the menu at the bottom, which stays in reach to close it or to go to another page.
 */
export function FeedsPanel({
    trigger,
}: {
    /** The button that opens and closes the panel. */
    trigger: ReactElement;
}) {
    const { isMobile, openMobile, setOpenMobile } = useSidebar();
    const { sidebar } = usePage().props;
    const { isCurrentUrl } = useCurrentUrl();
    const isOpen = isMobile && openMobile;

    // The layout persists between visits, so the panel must be closed.
    useEffect(
        () => router.on('navigate', () => setOpenMobile(false)),
        [setOpenMobile],
    );

    // A panel that leaves the menu usable does not keep the focus away from the page behind it.
    useEffect(() => {
        const page = document.getElementById('main-content');

        if (!isOpen || !page) {
            return;
        }

        page.inert = true;

        return () => {
            page.inert = false;
        };
    }, [isOpen]);

    return (
        <Sheet modal={false} open={isOpen} onOpenChange={setOpenMobile}>
            <SheetTrigger asChild>{trigger}</SheetTrigger>
            <SheetContent
                side="bottom"
                // Start at the top instead of at the first button, which is in the list.
                onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    (event.currentTarget as HTMLElement).focus();
                }}
                className="bottom-14 z-30 h-[calc(100svh-7.5rem)] gap-0 rounded-t-xl bg-sidebar text-sidebar-foreground outline-none! data-[state=open]:duration-300 motion-reduce:animate-none! md:hidden [&>button]:top-1 [&>button]:right-1 [&>button]:flex [&>button]:size-11 [&>button]:items-center [&>button]:justify-center [&>button]:opacity-100"
            >
                <SheetHeader className="pb-3">
                    <SheetTitle>Your feeds</SheetTitle>
                    <SheetDescription className="sr-only">
                        Open a feed or category, or add more.
                    </SheetDescription>
                </SheetHeader>
                <div className="grid grid-cols-2 gap-2 px-4 pb-3">
                    <Button asChild>
                        <Link href={create()} prefetch>
                            <Plus aria-hidden="true" />
                            Add feed
                        </Link>
                    </Button>
                    <Button
                        variant="outline"
                        asChild
                        className="aria-[current=page]:border-transparent aria-[current=page]:bg-selected aria-[current=page]:text-selected-foreground aria-[current=page]:shadow-none!"
                    >
                        <Link
                            href={discover()}
                            prefetch
                            aria-current={
                                isCurrentUrl(discover()) ? 'page' : undefined
                            }
                        >
                            <Compass aria-hidden="true" />
                            Discover
                        </Link>
                    </Button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t px-2">
                    {sidebar && (
                        <nav aria-label="Feeds">
                            <NavFeeds sidebar={sidebar} />
                        </nav>
                    )}
                </div>
                <div className="grid grid-cols-2 gap-2 border-t p-2">
                    <NavManageFeeds problemCount={sidebar?.problemCount ?? 0} />
                    <NavUser />
                </div>
            </SheetContent>
        </Sheet>
    );
}
