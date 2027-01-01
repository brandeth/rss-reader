import { useCallback, useEffect, useRef, useState } from 'react';
import day from '../../images/hero/day/banner.svg';
import night from '../../images/hero/night/banner.svg';
import { SunAndMoon } from '@/components/sun-and-moon';
import { ThemeSwitch } from '@/components/theme-switch';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { onAppearanceChange, useAppearance } from '@/hooks/use-appearance';
import { useIsVisible } from '@/hooks/use-is-visible';
import { useMovingScenery } from '@/hooks/use-moving-scenery';
import { fadePage, isReady, nextFrames } from '@/hooks/use-scene-change';
import { findLayers, loadLayers } from '@/lib/scene-layers';

const pictures = { light: day, dark: night };

/** The layers of both themes that are there already. */
function findAll(): Record<ResolvedAppearance, string | undefined> {
    return {
        light: findLayers(pictures.light),
        dark: findLayers(pictures.dark),
    };
}

async function loadPicture(theme: ResolvedAppearance): Promise<void> {
    const image = new Image();
    image.src = pictures[theme];
    await image.decode();
}

/**
 * A quiet harbor behind the title of a page, by day in the light theme and by night in the dark one. Its sun and moon switch the theme. The scenes are still pictures until their layers are loaded, and stay so when nothing should move.
 */
export function BannerScene() {
    const container = useRef<HTMLDivElement>(null);
    const { resolvedAppearance } = useAppearance();
    const canMove = useMovingScenery('(prefers-reduced-motion: no-preference)');
    const [layers, setLayers] = useState(findAll);
    // This is also never the case with high contrast, which hides it.
    const isVisible = useIsVisible(container);
    const [hasBothScenes, setHasBothScenes] = useState(false);

    useEffect(() => {
        if (canMove && isVisible) {
            loadLayers(pictures[resolvedAppearance]).then(
                () => setLayers(findAll()),
                () => {},
            );
        }
    }, [canMove, isVisible, resolvedAppearance]);

    /** Put the other scene on the page as well, so that one can fade into the other. */
    const prepareChange = useCallback(async () => {
        const other = document.documentElement.classList.contains('dark')
            ? 'light'
            : 'dark';
        await (canMove ? loadLayers(pictures[other]) : loadPicture(other));
        setLayers(findAll());
        setHasBothScenes(true);
    }, [canMove]);

    useEffect(() => {
        let isMounted = true;
        let isWaiting = false;

        const stop = onAppearanceChange(async ({ apply }) => {
            if (
                document.hidden ||
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ) {
                apply();
            } else if (!isWaiting) {
                isWaiting = true;
                await isReady(prepareChange());
                await nextFrames();
                isWaiting = false;

                if (isMounted) {
                    fadePage(apply);
                }
            }
        });

        return () => {
            isMounted = false;
            stop();
        };
    }, [prepareChange]);

    const prepareAhead = () => void prepareChange().catch(() => {});

    return (
        <>
            <div
                ref={container}
                aria-hidden="true"
                data-ready={hasBothScenes ? '' : undefined}
                className="banner-scene @container pointer-events-none absolute inset-x-0 top-0 -z-10 h-30 overflow-hidden select-none in-data-[contrast=high]:hidden forced-colors:hidden"
            >
                {/* The styles choose the scene, because the server does not know the theme. The browser only loads the one it shows. */}
                {(['light', 'dark'] as const).map((theme) => {
                    const content = canMove ? layers[theme] : undefined;

                    return (
                        <div
                            key={theme}
                            data-scene={theme}
                            data-paused={
                                isVisible && theme === resolvedAppearance
                                    ? undefined
                                    : ''
                            }
                        >
                            {content ? (
                                <div
                                    dangerouslySetInnerHTML={{
                                        __html: content,
                                    }}
                                />
                            ) : (
                                <img
                                    src={pictures[theme]}
                                    alt=""
                                    loading="lazy"
                                    className="h-30 w-full max-w-none"
                                />
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="@container pointer-events-none absolute inset-x-0 top-0 h-30 in-data-[contrast=high]:hidden forced-colors:hidden">
                <div className="banner-sky group absolute inset-0">
                    <SunAndMoon />
                    <ThemeSwitch
                        hasIcon={false}
                        onPointerEnter={prepareAhead}
                        onFocus={prepareAhead}
                        className="pointer-events-auto absolute top-(--sky-y) left-(--sky-x) size-11 -translate-1/2 cursor-pointer rounded-full hover:bg-transparent hover:outline-none! dark:hover:bg-transparent"
                    />
                </div>
            </div>
        </>
    );
}
