import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { returnToList } from '@/lib/read-state';
import type { BackLink } from '@/types';

export function BackToList({ title, url }: BackLink) {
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
                <span className="truncate">
                    <span className="sr-only">Back to </span>
                    {title}
                </span>
            </Link>
        </Button>
    );
}
