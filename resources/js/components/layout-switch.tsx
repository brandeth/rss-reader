import { router, usePage } from '@inertiajs/react';
import { AlignJustify, LayoutGrid, List } from 'lucide-react';
import { toast } from 'sonner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { update } from '@/routes/layout';
import type { Auth, ItemLayout } from '@/types';

const layouts = [
    { value: 'list', label: 'List', icon: List },
    { value: 'cards', label: 'Cards', icon: LayoutGrid },
    { value: 'compact', label: 'Compact', icon: AlignJustify },
] as const;

/**
 * Show the new layout at once, and save it for every list and device.
 */
function setLayout(layout: ItemLayout): void {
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
                onHttpException: fail,
                onNetworkError: fail,
            },
        );
}

export function LayoutSwitch() {
    const { layout } = usePage().props.auth.user;

    return (
        <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label="Layout"
            value={layout}
            onValueChange={(value) => value && setLayout(value as ItemLayout)}
        >
            {layouts.map(({ value, label, icon: Icon }) => (
                <Tooltip key={value}>
                    <TooltipTrigger asChild>
                        {/* The tooltip replaces data-state, so the chosen layout is styled by its ARIA state. */}
                        <ToggleGroupItem
                            value={value}
                            aria-label={label}
                            className="aria-checked:bg-selected aria-checked:text-selected-foreground pointer-coarse:size-11"
                        >
                            <Icon aria-hidden="true" />
                        </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent>{label}</TooltipContent>
                </Tooltip>
            ))}
        </ToggleGroup>
    );
}
