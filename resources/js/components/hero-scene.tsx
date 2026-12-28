import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { canMoveQuery, useSceneChange } from '@/hooks/use-scene-change';
import { changingLayers, loadImages, scenes, view } from '@/lib/scene';
import { cn } from '@/lib/utils';

function subscribe(listener: () => void) {
    const query = window.matchMedia(canMoveQuery);
    query.addEventListener('change', listener);

    return () => query.removeEventListener('change', listener);
}

/**
 * A lighthouse by the sea, by day in the light theme and by night in the dark one.
 */
export function HeroScene({ className }: { className?: string }) {
    const container = useRef<HTMLDivElement>(null);
    const { resolvedAppearance: theme } = useAppearance();
    const { change, isPrepared } = useSceneChange(container);
    const { wide, narrow } = scenes[theme];
    const [loadedTheme, setLoadedTheme] = useState<ResolvedAppearance>();
    const canMove = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(canMoveQuery).matches,
        () => false,
    );
    const isLayered = change !== null || (canMove && loadedTheme === theme);
    const isFading =
        change?.phase === 'settling' || change?.phase === 'leaving';
    const movingTheme = change?.phase === 'settling' ? change.from : theme;

    useEffect(() => {
        let isCurrent = true;

        if (canMove) {
            // Without all of its parts, the scene stays a still picture.
            void loadImages(scenes[theme].layers).then(
                () => isCurrent && setLoadedTheme(theme),
                () => {},
            );
        }

        return () => {
            isCurrent = false;
        };
    }, [canMove, theme]);

    return (
        // The browser draws images again when their color scheme, text color or border color changes, even when they use none of them. All are fixed here, so that changing the theme stays smooth.
        <div
            ref={container}
            className={cn(
                'relative isolate text-black scheme-light **:border-transparent',
                className,
            )}
        >
            <picture>
                <source
                    media="(min-width: 48rem)"
                    srcSet={wide}
                    width={view.width}
                    height={view.height}
                />
                <img
                    src={narrow}
                    alt=""
                    width={710}
                    height={590}
                    fetchPriority="high"
                    className={cn('h-auto w-full', isLayered && 'invisible')}
                />
            </picture>
            {isLayered && change?.phase !== 'playing' && (
                <div
                    className={cn(
                        'absolute inset-0',
                        (change?.phase === 'settling' ||
                            change?.phase === 'finishing') &&
                            'opacity-[0.001]',
                        isFading &&
                            'transition-opacity duration-150 ease-linear',
                    )}
                >
                    {scenes[movingTheme].layers.map(({ name, src, style }) => (
                        <img
                            key={name}
                            data-moving
                            src={src}
                            alt=""
                            className="absolute max-w-none"
                            style={style}
                        />
                    ))}
                </div>
            )}
            {(change || (isPrepared && isLayered)) && (
                // Nearly invisible instead of hidden, so that the browser has drawn it before it is needed. It trades places with the moving parts in a short fade, because they never line up with it exactly. Adding the two together keeps the brightness the same on the way.
                <div
                    className={cn(
                        'absolute inset-0',
                        (!change || change.phase === 'leaving') &&
                            'opacity-[0.001]',
                        isFading &&
                            'mix-blend-plus-lighter transition-opacity duration-150 ease-linear starting:opacity-[0.001]',
                    )}
                >
                    <div
                        data-part="glow"
                        className="absolute inset-0 bg-[radial-gradient(60%_75%_at_12%_70%,#ff7a2fcc,#ff9a5266_45%,transparent_75%)]"
                    />
                    {changingLayers.map(({ part, name, src, style }) => (
                        <img
                            key={name}
                            data-part={part}
                            src={src}
                            alt=""
                            className="absolute max-w-none will-change-[translate,opacity]"
                            style={style}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
