import { Head, router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { TryAsGuest } from '@/components/try-as-guest';
import { store } from '@/routes/guest';

export default function Guest() {
    const isStarted = useRef(false);

    useEffect(() => {
        if (!isStarted.current) {
            isStarted.current = true;
            router.post(store());
        }
    }, []);

    return (
        <>
            <Head title="Guest session" />
            <div className="space-y-4 text-center">
                <p className="text-sm text-muted-foreground">
                    Not taking you there? Start it yourself:
                </p>
                <TryAsGuest variant="outline" />
            </div>
        </>
    );
}

Guest.layout = {
    title: 'Opening Frontpage as a guest',
    description: 'Your starter feeds are on their way.',
};
