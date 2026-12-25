import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = {
    icon: LucideIcon;
    title: string;
    description: string;
    children?: ReactNode;
};

export function EmptyState({
    icon: Icon,
    title,
    description,
    children,
}: Props) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-lg bg-selected text-selected-foreground">
                <Icon aria-hidden="true" className="size-6" />
            </div>
            <div className="max-w-sm space-y-2">
                <h2 className="text-lg font-medium">{title}</h2>
                <p className="text-base text-muted-foreground">{description}</p>
            </div>
            {children}
        </div>
    );
}
