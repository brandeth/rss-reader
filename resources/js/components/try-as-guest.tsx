import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { store } from '@/routes/guest';

export function TryAsGuest(props: ComponentProps<typeof Button>) {
    return (
        <Button {...props} asChild>
            <Link href={store()} as="button">
                Try as guest
            </Link>
        </Button>
    );
}
