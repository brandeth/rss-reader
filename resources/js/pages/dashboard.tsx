import { Head } from '@inertiajs/react';
import { Rows3 } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';

export default function Dashboard() {
    return (
        <>
            <Head title="All Items" />
            <EmptyState
                icon={Rows3}
                title="No articles yet"
                description="Articles from the feeds you follow will appear here, newest first."
            />
        </>
    );
}

Dashboard.layout = {
    title: 'All Items',
};
