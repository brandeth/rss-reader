import { Head } from '@inertiajs/react';
import { Newspaper } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';

export default function Digest() {
    return (
        <>
            <Head title="Digest" />
            <EmptyState
                icon={Newspaper}
                title="Nothing to catch up on"
                description="A short summary of what you missed since your last visit will appear here."
            />
        </>
    );
}

Digest.layout = {
    title: 'Digest',
};
