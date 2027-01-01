import type { ReactNode } from 'react';
import { BackToList } from '@/components/back-to-list';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useHeaderVisibility } from '@/hooks/use-header-visibility';
import { cn } from '@/lib/utils';
import type { BackLink } from '@/types';

/**
 * The way back to a list, above an article. On phones it also has the actions of the article, and it leaves while scrolling down and returns while scrolling up.
 */
export function ReaderHeader({
    backTo,
    actions,
}: {
    backTo: BackLink;
    actions?: ReactNode;
}) {
    const { visibility, hasFocus, focusHandlers } = useHeaderVisibility();

    return (
        // It sticks out of view, just above the screen, so it scrolls away with the page and slides in from there.
        <header
            data-reader-header
            className={cn(
                'flex min-h-14 shrink-0 items-center gap-2 border-b bg-background px-4 py-2 motion-reduce:transition-none max-md:sticky max-md:-top-16 max-md:z-20 max-md:transition-[top] max-md:duration-300 md:px-6',
                visibility === 'shown' && 'max-md:top-0',
                // In place before the browser looks for the focus, which would move the page otherwise.
                !hasFocus &&
                    'max-md:has-focus-visible:top-0 max-md:has-focus-visible:transition-none',
            )}
            {...focusHandlers}
        >
            <SidebarTrigger className="-ml-1.5 max-md:hidden" />
            <BackToList {...backTo} />
            {actions && (
                <div className="-mr-2 ml-auto flex shrink-0 items-center md:hidden">
                    {actions}
                </div>
            )}
        </header>
    );
}
