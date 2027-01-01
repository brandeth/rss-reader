import {
    ALargeSmall,
    Bookmark,
    Circle,
    CircleCheck,
    Ellipsis,
    ExternalLink,
} from 'lucide-react';
import { BottomPanel } from '@/components/bottom-panel';
import { ReadingControls } from '@/components/display-controls';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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

function TextSettings() {
    return (
        <BottomPanel
            title="Text settings"
            description="Changes show in the article right away."
            trigger={
                <Button variant="ghost" size="icon" aria-label="Text settings">
                    <ALargeSmall aria-hidden="true" className="size-5" />
                </Button>
            }
        >
            <ReadingControls />
        </BottomPanel>
    );
}
