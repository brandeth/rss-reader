import { cn } from '@/lib/utils';

/**
 * A plain background, or the edge of one, that fades from day to night. Only its opacity changes, which is much cheaper than a color that changes. High contrast leaves it out.
 */
export function LandingGround({
    of,
    className,
    ...props
}: {
    of: 'page' | 'sidebar' | 'card' | 'edge';
    className?: string;
    /** When it appears in the entrance, in milliseconds. */
    'data-color'?: number;
}) {
    return (
        <div
            {...props}
            aria-hidden="true"
            data-ground={of}
            className={cn(
                'pointer-events-none in-data-[contrast=high]:hidden forced-colors:hidden',
                className,
            )}
        />
    );
}
