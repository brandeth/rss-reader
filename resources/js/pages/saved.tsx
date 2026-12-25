import { Head } from '@inertiajs/react';
import { Bookmark } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';

export default function Saved() {
    return (
        <>
            <Head title="Saved" />
            <EmptyState
                icon={Bookmark}
                title="Nothing saved yet"
                description="Articles you save for later will appear here."
            />
        </>
    );
}

Saved.layout = {
    title: 'Saved',
};
