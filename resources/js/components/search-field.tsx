import { Search, X } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export function SearchField({
    ref,
    label,
    text,
    onChange,
    onSubmit,
    onClear,
    maxLength = 100,
    errorId,
    className,
}: {
    ref?: Ref<HTMLInputElement>;
    label: string;
    text: string;
    onChange: (text: string) => void;
    onSubmit: () => void;
    /** Adds a button on phones, where browsers often have none. */
    onClear?: () => void;
    maxLength?: number;
    /** The element that explains what is wrong with the text. */
    errorId?: string;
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
                maxLength={maxLength}
                aria-invalid={errorId ? true : undefined}
                aria-describedby={errorId}
                value={text}
                onChange={(event) => onChange(event.target.value)}
                className={cn(
                    'pl-9 text-ellipsis',
                    onClear &&
                        'max-md:pr-11 max-md:[&::-webkit-search-cancel-button]:hidden',
                )}
            />
            {onClear && text !== '' && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Clear search"
                    onClick={onClear}
                    className="absolute top-1/2 right-0 -translate-y-1/2 md:hidden"
                >
                    <X aria-hidden="true" />
                </Button>
            )}
        </form>
    );
}
