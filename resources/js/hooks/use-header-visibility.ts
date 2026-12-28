import type { FocusEventHandler } from 'react';
import { useEffect, useState } from 'react';
import type { HeaderVisibility } from '@/lib/header-visibility';
import { headerVisibility } from '@/lib/header-visibility';

/** The focus brings the header back without scrolling, and scrolling down still hides it. */
export function useHeaderVisibility(): {
    visibility: HeaderVisibility;
    hasFocus: boolean;
    focusHandlers: {
        onFocus: FocusEventHandler;
        onBlur: FocusEventHandler;
    };
} {
    const [visibility, setVisibility] = useState<HeaderVisibility>('top');
    const [hasFocus, setHasFocus] = useState(false);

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

    const onFocus: FocusEventHandler = ({ target }) => {
        setHasFocus(true);

        if (window.scrollY > 0 && target.matches(':focus-visible')) {
            setVisibility('shown');
        }
    };

    const onBlur: FocusEventHandler = ({ currentTarget, relatedTarget }) =>
        setHasFocus(currentTarget.contains(relatedTarget));

    return { visibility, hasFocus, focusHandlers: { onFocus, onBlur } };
}
