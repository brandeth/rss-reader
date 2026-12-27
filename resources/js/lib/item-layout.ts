import { router } from '@inertiajs/react';
import { AlignJustify, LayoutGrid, List } from 'lucide-react';
import { toast } from 'sonner';
import { update } from '@/routes/layout';
import type { Auth, ItemLayout } from '@/types';

export const layouts = [
    { value: 'list', label: 'List', icon: List },
    { value: 'cards', label: 'Cards', icon: LayoutGrid },
    { value: 'compact', label: 'Compact', icon: AlignJustify },
] as const;

/**
 * Show the new layout at once, and save it for every list and device.
 */
export function setLayout(layout: ItemLayout, onSuccess?: () => void): void {
    const fail = () => {
        toast.error('The layout could not be saved. Try again.');

        return false;
    };

    // Only the preference is requested, so that the list keeps the pages that were loaded.
    router
        .optimistic<{ auth: Auth }>(({ auth }) => ({
            auth: { ...auth, user: { ...auth.user, layout } },
        }))
        .put(
            update.url(),
            { layout },
            {
                async: true,
                showProgress: false,
                preserveScroll: true,
                preserveState: true,
                only: ['auth'],
                onSuccess,
                onHttpException: fail,
                onNetworkError: fail,
            },
        );
}
