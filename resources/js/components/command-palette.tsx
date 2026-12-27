import { router, usePage } from '@inertiajs/react';
import {
    Accessibility,
    Folder,
    Keyboard,
    Plus,
    Search,
    Settings,
    SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentProps, KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { FeedIcon } from '@/components/feed-icon';
import {
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { findCommands } from '@/lib/commands';
import type { Command } from '@/lib/commands';
import { layouts, setLayout } from '@/lib/item-layout';
import { mainNavItems } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { accessibility, search as searchRoute } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { show as showCategory, uncategorized } from '@/routes/categories';
import { edit as editProfile } from '@/routes/profile';
import { create, index, show as showFeed } from '@/routes/subscriptions';
import type { NavItem, SidebarData } from '@/types';

function useCommands(sidebar: SidebarData, onShowHelp: () => void): Command[] {
    const { user } = usePage().props.auth;

    const goTo = (
        kind: string,
        label: string,
        href: NavItem['href'],
        icon: Command['icon'],
        id = label,
    ): Command => ({
        id: `${kind} ${id}`,
        kind,
        label,
        icon,
        run: () => router.visit(href),
    });

    const groups = [...sidebar.categories, sidebar.uncategorized];

    return [
        ...mainNavItems.map(({ title, href, icon: Icon }) =>
            goTo('Page', title, href, Icon && <Icon />),
        ),
        goTo('Page', 'Manage feeds', index(), <SlidersHorizontal />),
        goTo('Page', 'Add feed', create(), <Plus />),
        goTo(
            'Page',
            'Settings',
            user.is_guest ? editAppearance() : editProfile(),
            <Settings />,
        ),
        goTo('Page', 'Accessibility', accessibility(), <Accessibility />),
        {
            id: 'help',
            kind: 'Help',
            label: 'Keyboard shortcuts',
            icon: <Keyboard />,
            run: onShowHelp,
        },
        ...layouts.map(({ value, label, icon: Icon }) => ({
            id: `layout ${value}`,
            kind: value === user.layout ? 'Current layout' : 'Layout',
            label: `${label} layout`,
            icon: <Icon />,
            run: () =>
                setLayout(value, () =>
                    toast.success(`Lists now use the ${value} layout.`),
                ),
        })),
        ...sidebar.categories.map(({ id, name }) =>
            goTo('Category', name, showCategory(id), <Folder />, String(id)),
        ),
        ...(sidebar.uncategorized.feeds.length > 0
            ? [goTo('Category', 'Uncategorized', uncategorized(), <Folder />)]
            : []),
        ...groups
            .flatMap((group) => group.feeds)
            .map(({ id, title, iconUrl }) =>
                goTo(
                    'Feed',
                    title,
                    showFeed(id),
                    <FeedIcon url={iconUrl} />,
                    String(id),
                ),
            ),
    ];
}

/**
 * Find a page, category, feed or action by typing a part of its name.
 */
export function CommandPalette({
    onCloseAutoFocus,
    ...props
}: ComponentProps<typeof CommandSearch> & {
    onCloseAutoFocus: (event: Event) => void;
}) {
    return (
        <DialogContent
            onCloseAutoFocus={onCloseAutoFocus}
            // A closing animation would keep focus, and the keys that are pressed meanwhile.
            className="top-4 translate-y-0 animate-none! gap-0 overflow-hidden p-0 sm:top-[15vh]"
        >
            <DialogTitle className="sr-only">Commands</DialogTitle>
            <DialogDescription className="sr-only">
                Type to find a page, category, feed or action.
            </DialogDescription>
            <CommandSearch {...props} />
        </DialogContent>
    );
}

/**
 * Only exists while the palette is open, so that it starts empty every time.
 */
function CommandSearch({
    sidebar,
    onClose,
    onShowHelp,
}: {
    sidebar: SidebarData;
    onClose: () => void;
    onShowHelp: () => void;
}) {
    const [text, setText] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const list = useRef<HTMLUListElement>(null);
    const id = useId();
    const search = text.trim();
    const matches = findCommands(useCommands(sidebar, onShowHelp), search);
    const commands: Command[] =
        search === ''
            ? matches
            : [
                  ...matches,
                  {
                      id: 'search',
                      kind: 'Search',
                      label: `Search articles for “${search}”`,
                      icon: <Search />,
                      run: () =>
                          router.visit(searchRoute({ query: { search } })),
                  },
              ];

    useEffect(() => {
        list.current
            ?.querySelector('[aria-selected="true"]')
            ?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, text]);

    const run = (command: Command) => {
        onClose();
        command.run();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        // Enter also confirms a word in some languages.
        if (event.nativeEvent.isComposing) {
            return;
        }

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            const step = event.key === 'ArrowDown' ? 1 : -1;
            event.preventDefault();
            setActiveIndex(
                (activeIndex + step + commands.length) % commands.length,
            );
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            run(commands[activeIndex]);
        }
    };

    return (
        <>
            <div className="flex items-center gap-3 border-b pr-12 pl-4">
                <Search
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                />
                <input
                    type="text"
                    role="combobox"
                    aria-label="Find a page, category, feed or action"
                    aria-expanded="true"
                    aria-controls={`${id}-list`}
                    aria-activedescendant={`${id}-${activeIndex}`}
                    aria-autocomplete="list"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={100}
                    placeholder="Go to a feed, search, change layout…"
                    value={text}
                    onChange={(event) => {
                        setText(event.target.value);
                        setActiveIndex(0);
                    }}
                    onKeyDown={handleKeyDown}
                    className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-muted-foreground"
                />
            </div>
            <ul
                ref={list}
                id={`${id}-list`}
                role="listbox"
                aria-label="Commands"
                className="max-h-[min(24rem,60dvh)] scroll-py-2 overflow-y-auto p-2"
            >
                {commands.map((command, index) => (
                    <li
                        key={command.id}
                        id={`${id}-${index}`}
                        role="option"
                        aria-selected={index === activeIndex}
                        // Unlike entering, moving does not happen when the list scrolls below the pointer.
                        onPointerMove={() => setActiveIndex(index)}
                        // Keep focus in the text field.
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => run(command)}
                        className={cn(
                            'flex min-h-9 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm pointer-coarse:min-h-11 [&_svg]:size-4 [&_svg]:shrink-0',
                            index === activeIndex &&
                                'bg-selected text-selected-foreground',
                        )}
                    >
                        <span aria-hidden="true" className="contents">
                            {command.icon}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                            {command.label}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                            {command.kind}
                        </span>
                    </li>
                ))}
            </ul>
            <p role="status" className="sr-only">
                {search !== '' &&
                    (matches.length === 1
                        ? '1 match'
                        : `${matches.length} matches`)}
            </p>
        </>
    );
}
