import { useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

/**
 * Settings at the bottom of phones. The page stays visible and can scroll while they are open, to see what they change.
 */
export function BottomPanel({
    title,
    description,
    trigger,
    children,
}: {
    title: string;
    /** Only for screen readers. */
    description: string;
    /** The button that opens the panel. */
    trigger: ReactElement;
    children: ReactNode;
}) {
    const button = useRef<HTMLButtonElement>(null);

    // The button can be out of view by now, and the page would scroll up to it.
    const returnFocus = (event: Event) => {
        event.preventDefault();

        if (document.activeElement === document.body) {
            button.current?.focus({ preventScroll: true });
        }
    };

    return (
        <Sheet modal={false}>
            <SheetTrigger ref={button} asChild>
                {trigger}
            </SheetTrigger>
            <SheetContent
                side="bottom"
                onCloseAutoFocus={returnFocus}
                className="max-h-[55svh] gap-0 rounded-t-xl md:hidden [&>button]:top-1 [&>button]:right-1 [&>button]:flex [&>button]:size-11 [&>button]:items-center [&>button]:justify-center [&>button]:opacity-100"
            >
                <SheetHeader className="pb-3">
                    <SheetTitle>{title}</SheetTitle>
                    <SheetDescription className="sr-only">
                        {description}
                    </SheetDescription>
                </SheetHeader>
                <div className="overflow-y-auto overscroll-contain px-4 pb-6">
                    {children}
                </div>
            </SheetContent>
        </Sheet>
    );
}
