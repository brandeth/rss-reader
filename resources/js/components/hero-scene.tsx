import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { canMoveQuery, useSceneChange } from '@/hooks/use-scene-change';
import { loadParts, parts, stills, view } from '@/lib/scene';
import { synchronize } from '@/lib/scene-change';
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
    const { isChanging, isPrepared } = useSceneChange(container);
    const [loadedTheme, setLoadedTheme] = useState<ResolvedAppearance>();
    const canMove = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(canMoveQuery).matches,
        () => false,
    );
    const isLayered = isChanging || (canMove && loadedTheme === theme);
    const hasBothThemes = isLayered && (isChanging || isPrepared);

    useLayoutEffect(() => {
        if (hasBothThemes) {
            synchronize(container.current!);
        }
    }, [hasBothThemes]);

    useEffect(() => {
        let isCurrent = true;

        if (canMove) {
            // Without all of its parts, the scene stays a still picture.
            void loadParts(theme).then(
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
                'relative text-black scheme-light **:border-transparent',
                className,
            )}
        >
            {/* Both are on the page and the styles show one of them, because the server does not know the theme. The browser only loads the one it shows. */}
            {(['light', 'dark'] as const).map((stillTheme) => (
                <picture
                    key={stillTheme}
                    data-still={stillTheme}
                    className={
                        stillTheme === 'dark'
                            ? 'hidden dark:block'
                            : 'dark:hidden'
                    }
                >
                    <source
                        media="(min-width: 48rem)"
                        srcSet={stills[stillTheme].wide}
                        width={view.width}
                        height={view.height}
                    />
                    <img
                        loading="lazy"
                        src={stills[stillTheme].narrow}
                        alt=""
                        width={710}
                        height={590}
                        fetchPriority="high"
                        className={cn(
                            'h-auto w-full',
                            isLayered && 'invisible',
                        )}
                    />
                </picture>
            ))}
            {isChanging && (
                <div
                    data-part="glow"
                    className="absolute inset-0 bg-[radial-gradient(60%_75%_at_12%_70%,#ff7a2fcc,#ff9a5266_45%,transparent_75%)]"
                />
            )}
            {isLayered &&
                parts
                    .filter((part) => hasBothThemes || part.theme === theme)
                    .map(({ part, theme: partTheme, name, src, style }) => (
                        // Each image fades by itself, which is much faster than fading several of them as one.
                        <div
                            key={name}
                            data-part={part}
                            className={cn(
                                'absolute inset-0',
                                // The sun grows from its own center.
                                part === 'sun' && 'origin-[10.8%_16%]',
                                // Nearly invisible instead of hidden, so that the browser has drawn it before it is needed.
                                !isChanging &&
                                    partTheme !== theme &&
                                    'opacity-[0.001]',
                            )}
                        >
                            <img
                                src={src}
                                alt=""
                                className={cn(
                                    'absolute max-w-none',
                                    // Each image gets its own layer ahead of time, so that nothing is drawn again when the change starts.
                                    hasBothThemes && 'will-change-[translate]',
                                )}
                                style={style}
                            />
                        </div>
                    ))}
        </div>
    );
}
