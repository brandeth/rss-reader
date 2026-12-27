import { Search } from 'lucide-react';
import type { Ref } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export function SearchField({
    ref,
    label,
    text,
    onChange,
    onSubmit,
    className,
}: {
    ref?: Ref<HTMLInputElement>;
    label: string;
    text: string;
    onChange: (text: string) => void;
    onSubmit: () => void;
    className?: string;
}) {
    return (
        <form
            role="search"
            className={cn('relative w-full', className)}
            onSubmit={(event) => {
                event.preventDefault();
                onSubmit();
            }}
        >
            <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
                ref={ref}
                type="search"
                aria-label={label}
                placeholder={label}
                maxLength={100}
                value={text}
                onChange={(event) => onChange(event.target.value)}
                className="pl-9"
            />
        </form>
    );
}
