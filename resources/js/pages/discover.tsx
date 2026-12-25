import { Head } from '@inertiajs/react';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';

export default function Discover() {
    return (
        <>
            <Head title="Discover" />
            <EmptyState
                icon={Compass}
                title="No suggestions yet"
                description="Feeds worth following, grouped by topic, will appear here."
            />
        </>
    );
}

Discover.layout = {
    title: 'Discover',
};
