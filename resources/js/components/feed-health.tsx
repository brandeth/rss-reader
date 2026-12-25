import { CircleCheck, CircleX, Clock, Moon, TriangleAlert } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FeedHealth as FeedHealthValue } from '@/types';

const states: Record<
    FeedHealthValue,
    { label: string; icon: LucideIcon; className: string }
> = {
    pending: {
        label: 'Waiting for first check',
        icon: Clock,
        className: 'text-muted-foreground',
    },
    healthy: {
        label: 'Healthy',
        icon: CircleCheck,
        className: 'text-success',
    },
    quiet: {
        label: 'Quiet for 30+ days',
        icon: Moon,
        className: 'text-muted-foreground',
    },
    error: {
        label: 'Not updating',
        icon: TriangleAlert,
        className: 'text-warning',
    },
    dead: {
        label: 'Stopped working',
        icon: CircleX,
        className: 'text-destructive-foreground',
    },
};

export function FeedHealth({ health }: { health: FeedHealthValue }) {
    const { label, icon: Icon, className } = states[health];

    return (
        <span className={cn('inline-flex items-center gap-1', className)}>
            <Icon aria-hidden="true" className="size-3.5 shrink-0" />
            {label}
        </span>
    );
}
