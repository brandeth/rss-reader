import { useEffect, useRef, useState } from 'react';
import night from '../../images/hero/night/banner.svg';
import { useMovingScenery } from '@/hooks/use-moving-scenery';
import { cn } from '@/lib/utils';

let loadedLayers: string | null = null;

/**
 * The browser already has this file as the still picture. Without the element around them, its layers can move one by one. Their size rules have to follow the header instead of the window.
 */
async function loadLayers(): Promise<string> {
    if (!loadedLayers) {
        const response = await fetch(night);

        if (!response.ok) {
            throw new Error(
                `The night scene failed to load: ${response.status}`,
            );
        }

        loadedLayers = (await response.text())
            .replace(/^<svg[^>]*>/, '')
            .replace(/<\/svg>\s*$/, '')
            .replaceAll('@media (', '@container (');
    }

    return loadedLayers;
}

/**
 * A quiet harbor at night. It is a still picture until its layers are loaded, and stays one when nothing should move.
 */
export function NightScene({ className }: { className?: string }) {
    const container = useRef<HTMLDivElement>(null);
    const canMove = useMovingScenery('(prefers-reduced-motion: no-preference)');
    const [layers, setLayers] = useState(loadedLayers);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        let isInView = false;
        const update = () => setIsVisible(isInView && !document.hidden);
        // This is also never in view in the light theme and with high contrast, which hide it.
        const observer = new IntersectionObserver((entries) => {
            isInView = entries.at(-1)!.isIntersecting;
            update();
        });
        observer.observe(container.current!);
        document.addEventListener('visibilitychange', update);

        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', update);
        };
    }, []);

    useEffect(() => {
        if (canMove && isVisible && !layers) {
            loadLayers().then(setLayers, () => {});
        }
    }, [canMove, isVisible, layers]);

    return (
        <div
            ref={container}
            aria-hidden="true"
            data-paused={isVisible ? undefined : ''}
            className={cn(
                'night-scene @container pointer-events-none overflow-hidden select-none',
                className,
            )}
        >
            {canMove && layers ? (
                <div dangerouslySetInnerHTML={{ __html: layers }} />
            ) : (
                <img
                    src={night}
                    alt=""
                    loading="lazy"
                    className="h-30 w-full max-w-none"
                />
            )}
        </div>
    );
}
