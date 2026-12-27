import { usePage } from '@inertiajs/react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { layouts, setLayout } from '@/lib/item-layout';
import type { ItemLayout } from '@/types';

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
