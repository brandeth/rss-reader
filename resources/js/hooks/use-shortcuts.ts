import { useEffect } from 'react';
import { addShortcuts } from '@/lib/shortcuts';
import type { Shortcuts } from '@/lib/shortcuts';

/**
 * Make shortcuts available while a component is on the page.
 */
export function useShortcuts(shortcuts: Shortcuts) {
    useEffect(() => addShortcuts(shortcuts), [shortcuts]);
}
