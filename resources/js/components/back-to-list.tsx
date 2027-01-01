import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { returnToList } from '@/lib/read-state';
import { cn } from '@/lib/utils';
import type { BackLink } from '@/types';

export function BackToList({ title, url, isTitleRepeated = false }: BackLink) {
    return (
        <Button
            variant="ghost"
            size="sm"
            asChild
            className="min-w-0 max-md:-ml-2.5"
        >
            <Link
                href={url}
                onClick={(event) => {
                    if (returnToList(url)) {
                        event.preventDefault();
                    }
                }}
            >
                <ArrowLeft aria-hidden="true" />
                {isTitleRepeated && (
                    <span className="md:hidden">
                        Back
                        <span className="sr-only"> to {title}</span>
                    </span>
                )}
                <span
                    className={cn(
                        'truncate',
                        isTitleRepeated && 'max-md:hidden',
                    )}
                >
                    <span className="sr-only">Back to </span>
                    {title}
                </span>
            </Link>
        </Button>
    );
}
