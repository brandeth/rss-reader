import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * The browser's own select with our arrow, because browsers put theirs at the very edge.
 */
export function NativeSelect({
    className,
    ...props
}: Omit<ComponentProps<'select'>, 'className'> & {
    /** For the size of the whole field. */
    className?: string;
}) {
    return (
        <div className={cn('relative min-w-0', className)}>
            <select
                {...props}
                className="h-9 w-full appearance-none truncate rounded-md border border-input bg-background pr-9 pl-3 text-base shadow-xs md:text-sm pointer-coarse:h-11"
            />
            <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
        </div>
    );
}
