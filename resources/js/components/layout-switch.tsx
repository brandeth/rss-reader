import { usePage } from '@inertiajs/react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { layouts, setLayout } from '@/lib/item-layout';
import type { ItemLayout } from '@/types';

export function LayoutSwitch({
    hasLabels = false,
}: {
    /** Show the names instead of tooltips, across the full width. */
    hasLabels?: boolean;
}) {
    const { layout } = usePage().props.auth.user;

    return (
        <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label="Layout"
            value={layout}
            onValueChange={(value) => value && setLayout(value as ItemLayout)}
            className={hasLabels ? 'w-full' : undefined}
        >
            {layouts.map(({ value, label, icon: Icon }) =>
                hasLabels ? (
                    <ToggleGroupItem
                        key={value}
                        value={value}
                        className="h-11 flex-1 aria-checked:bg-selected aria-checked:text-selected-foreground"
                    >
                        <Icon aria-hidden="true" />
                        {label}
                    </ToggleGroupItem>
                ) : (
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
                ),
            )}
        </ToggleGroup>
    );
}
