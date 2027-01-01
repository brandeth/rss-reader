import {
    ALargeSmall,
    Bookmark,
    Circle,
    CircleCheck,
    Ellipsis,
    ExternalLink,
} from 'lucide-react';
import { useRef } from 'react';
import { ReadingControls } from '@/components/display-controls';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { setArticleRead } from '@/lib/read-state';
import { setArticleSaved } from '@/lib/saved-state';
import type { ReaderPageProps } from '@/types';

/**
 * What someone can do with an article, for the header on phones.
 */
export function ReaderActions({
    article,
    isRead,
    isSaved,
}: Pick<ReaderPageProps, 'article' | 'isRead' | 'isSaved'>) {
    return (
        <>
            <TextSettings />
            <Button
                variant="ghost"
                size="icon"
                aria-label={isSaved ? 'Remove from saved' : 'Save for later'}
                onClick={() => setArticleSaved(article.id, !isSaved)}
            >
                <Bookmark
                    aria-hidden="true"
                    className={
                        isSaved ? 'fill-current text-primary' : undefined
                    }
                />
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="More options"
                    >
                        <Ellipsis aria-hidden="true" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    align="end"
                    className="min-w-48 pointer-coarse:**:[[role^=menuitem]]:min-h-11"
                >
                    {article.url && (
                        <DropdownMenuItem asChild>
                            <a
                                href={article.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <ExternalLink aria-hidden="true" />
                                Read original
                                <span className="sr-only">
                                    {' '}
                                    (opens in new tab)
                                </span>
                            </a>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                        onSelect={() => setArticleRead(article.id, !isRead)}
                    >
                        {isRead ? (
                            <Circle aria-hidden="true" />
                        ) : (
                            <CircleCheck aria-hidden="true" />
                        )}
                        {isRead ? 'Mark as unread' : 'Mark as read'}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </>
    );
}

/** The article stays visible and can scroll while the settings are open, to see what they change. */
function TextSettings() {
    const trigger = useRef<HTMLButtonElement>(null);

    // The header can be out of view by now, and the page would scroll up to it.
    const returnFocus = (event: Event) => {
        event.preventDefault();

        if (document.activeElement === document.body) {
            trigger.current?.focus({ preventScroll: true });
        }
    };

    return (
        <Sheet modal={false}>
            <SheetTrigger asChild>
                <Button
                    ref={trigger}
                    variant="ghost"
                    size="icon"
                    aria-label="Text settings"
                >
                    <ALargeSmall aria-hidden="true" className="size-5" />
                </Button>
            </SheetTrigger>
            <SheetContent
                side="bottom"
                onCloseAutoFocus={returnFocus}
                className="max-h-[55svh] gap-0 rounded-t-xl md:hidden [&>button]:top-1 [&>button]:right-1 [&>button]:flex [&>button]:size-11 [&>button]:items-center [&>button]:justify-center [&>button]:opacity-100"
            >
                <SheetHeader className="pb-3">
                    <SheetTitle>Text settings</SheetTitle>
                    <SheetDescription className="sr-only">
                        Changes show in the article right away.
                    </SheetDescription>
                </SheetHeader>
                <div className="overflow-y-auto overscroll-contain px-4 pb-6">
                    <ReadingControls />
                </div>
            </SheetContent>
        </Sheet>
    );
}
