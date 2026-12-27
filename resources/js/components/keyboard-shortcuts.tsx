import { router } from '@inertiajs/react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { CommandPalette } from '@/components/command-palette';
import { ShortcutHelp } from '@/components/shortcut-help';
import { Dialog } from '@/components/ui/dialog';
import { useShortcuts } from '@/hooks/use-shortcuts';
import { useSingleKeys } from '@/hooks/use-single-keys';
import { readKeys, runShortcut } from '@/lib/shortcuts';
import { dashboard, saved, search } from '@/routes';
import { index } from '@/routes/subscriptions';
import type { SidebarData } from '@/types';

const OPEN_OVERLAY = ['dialog', 'alertdialog', 'menu', 'listbox']
    .map((role) => `[role="${role}"][data-state="open"]`)
    .join();

function isTyping(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            target.matches(
                'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"])',
            ))
    );
}

function focusSearch(): void {
    const field = document.querySelector<HTMLInputElement>(
        '#main-content input[type="search"]',
    );

    if (field) {
        field.focus();
        field.select();
    } else {
        // This page focuses its field by itself.
        router.visit(search());
    }
}

/**
 * Listens for shortcuts, and shows the command palette and the list of shortcuts.
 */
export function KeyboardShortcuts({ sidebar }: { sidebar: SidebarData }) {
    const [dialog, setDialog] = useState<'commands' | 'help' | null>(null);
    const focusedBefore = useRef<Element | null>(null);
    const { areSingleKeysOn } = useSingleKeys();

    const show = (name: 'commands' | 'help') => {
        if (dialog === null) {
            focusedBefore.current = document.activeElement;
        }

        setDialog(name);
    };

    const close = () => setDialog(null);

    useShortcuts({
        'g h': () => router.visit(dashboard()),
        'g s': () => router.visit(saved()),
        'g f': () => router.visit(index()),
        '/': focusSearch,
        '?': () => show('help'),
        'mod+k': () => (dialog === 'commands' ? close() : show('commands')),
    });

    const handleKeyDown = useEffectEvent((event: globalThis.KeyboardEvent) => {
        const hasModifier = event.ctrlKey || event.metaKey;

        if (
            event.defaultPrevented ||
            event.isComposing ||
            (!hasModifier && (!areSingleKeysOn || isTyping(event.target))) ||
            // The palette can be closed or opened from here, but other dialogs and menus come first.
            (dialog === null
                ? document.querySelector(OPEN_OVERLAY) !== null
                : !hasModifier)
        ) {
            return;
        }

        const keys = readKeys(event);

        if (keys !== null && runShortcut(keys)) {
            event.preventDefault();
        }
    });

    useEffect(() => {
        const listener = (event: globalThis.KeyboardEvent) =>
            handleKeyDown(event);
        window.addEventListener('keydown', listener);

        return () => window.removeEventListener('keydown', listener);
    }, []);

    /** Go back to the article that was selected, unless a new page or dialog already took over. */
    const returnFocus = (event: Event) => {
        event.preventDefault();

        if (
            dialog === null &&
            document.activeElement === document.body &&
            focusedBefore.current instanceof HTMLElement
        ) {
            focusedBefore.current.focus();
        }
    };

    const handleOpenChange = (isOpen: boolean) => !isOpen && close();

    return (
        <>
            <Dialog
                open={dialog === 'commands'}
                onOpenChange={handleOpenChange}
            >
                <CommandPalette
                    sidebar={sidebar}
                    onClose={close}
                    onShowHelp={() => show('help')}
                    onCloseAutoFocus={returnFocus}
                />
            </Dialog>
            <Dialog open={dialog === 'help'} onOpenChange={handleOpenChange}>
                <ShortcutHelp onCloseAutoFocus={returnFocus} />
            </Dialog>
        </>
    );
}
