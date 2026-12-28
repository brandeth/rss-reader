import { useEffect, useState } from 'react';
import type { HeaderVisibility } from '@/lib/header-visibility';
import { headerVisibility } from '@/lib/header-visibility';

export function useHeaderVisibility(): HeaderVisibility {
    const [visibility, setVisibility] = useState<HeaderVisibility>('top');

    useEffect(() => {
        let previous = window.scrollY;

        const update = () => {
            // Phones can scroll past the end of the page and bounce back, which is not scrolling up.
            const end =
                document.documentElement.scrollHeight - window.innerHeight;
            const current = Math.min(window.scrollY, end);
            const next = headerVisibility(previous, current);

            if (next) {
                previous = current;
                setVisibility(next);
            }
        };

        window.addEventListener('scroll', update, { passive: true });

        return () => window.removeEventListener('scroll', update);
    }, []);

    return visibility;
}
