import { usePage } from '@inertiajs/react';
import { CheckCheck, Ellipsis, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { LayoutSwitch } from '@/components/layout-switch';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { layouts, setLayout } from '@/lib/item-layout';
import type { ItemLayout } from '@/types';

/**
 * What someone can do with a list, at the end of its bar. A narrow bar has one menu instead of the buttons.
 */
export function ListActions({
    onRefresh,
    onMarkAllRead,
    hasUnread = false,
    children,
}: {
    onRefresh?: () => void;
    onMarkAllRead?: () => void;
    hasUnread?: boolean;
    /** More items for the end of the menu. */
    children?: ReactNode;
}) {
    const { layout } = usePage().props.auth.user;

    return (
        <>
            <div className="ml-auto hidden shrink-0 items-center gap-2 @3xl:flex">
                <LayoutSwitch />
                {onRefresh && (
                    <Button variant="outline" size="sm" onClick={onRefresh}>
                        <RefreshCw aria-hidden="true" />
                        Refresh
                    </Button>
                )}
                {onMarkAllRead && (
                    <Button
                        variant="outline"
                        size="sm"
                        aria-disabled={!hasUnread}
                        onClick={() => hasUnread && onMarkAllRead()}
                        className="aria-disabled:opacity-50"
                    >
                        <CheckCheck aria-hidden="true" />
                        Mark all read
                    </Button>
                )}
            </div>
            <div className="ml-auto shrink-0 @3xl:hidden">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="outline"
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
                        <DropdownMenuLabel>Layout</DropdownMenuLabel>
                        <DropdownMenuRadioGroup
                            value={layout}
                            onValueChange={(value) =>
                                setLayout(value as ItemLayout)
                            }
                        >
                            {layouts.map(({ value, label }) => (
                                <DropdownMenuRadioItem
                                    key={value}
                                    value={value}
                                >
                                    {label}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                        {(onRefresh || onMarkAllRead) && (
                            <DropdownMenuSeparator />
                        )}
                        {onRefresh && (
                            <DropdownMenuItem onSelect={onRefresh}>
                                <RefreshCw aria-hidden="true" />
                                Refresh
                            </DropdownMenuItem>
                        )}
                        {onMarkAllRead && (
                            <DropdownMenuItem
                                disabled={!hasUnread}
                                onSelect={onMarkAllRead}
                            >
                                <CheckCheck aria-hidden="true" />
                                Mark all read
                            </DropdownMenuItem>
                        )}
                        {children}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </>
    );
}
