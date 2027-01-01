import type { RefObject } from 'react';
import { useEffect, useState } from 'react';

/** Whether an element is on the screen of a page that is open. This is never the case for one that the styles hide. */
export function useIsVisible(ref: RefObject<HTMLElement | null>): boolean {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        let isInView = false;
        const update = () => setIsVisible(isInView && !document.hidden);
        const observer = new IntersectionObserver((entries) => {
            isInView = entries.at(-1)!.isIntersecting;
            update();
        });
        observer.observe(ref.current!);
        document.addEventListener('visibilitychange', update);

        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', update);
        };
    }, [ref]);

    return isVisible;
}
