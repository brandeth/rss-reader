import { useCallback, useEffect, useRef, useState } from 'react';
import day from '../../images/hero/day/banner.svg';
import night from '../../images/hero/night/banner.svg';
import { SunAndMoon } from '@/components/sun-and-moon';
import { ThemeSwitch } from '@/components/theme-switch';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { onAppearanceChange, useAppearance } from '@/hooks/use-appearance';
import { useMovingScenery } from '@/hooks/use-moving-scenery';
import { fadePage, isReady, nextFrames } from '@/hooks/use-scene-change';

const pictures = { light: day, dark: night };
const loadedLayers: Partial<Record<ResolvedAppearance, string>> = {};

/**
 * The browser already has the file of the still picture. Without the element around them, its layers can move one by one. Their size rules have to follow the header instead of the window.
 */
async function loadLayers(theme: ResolvedAppearance): Promise<void> {
    if (loadedLayers[theme]) {
        return;
    }

    const response = await fetch(pictures[theme]);

    if (!response.ok) {
        throw new Error(`The scene failed to load: ${response.status}`);
    }

    loadedLayers[theme] = (await response.text())
        .replace(/^<svg[^>]*>/, '')
        .replace(/<\/svg>\s*$/, '')
        .replaceAll('@media (', '@container (');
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
    const [layers, setLayers] = useState({ ...loadedLayers });
    const [isVisible, setIsVisible] = useState(false);
    const [hasBothScenes, setHasBothScenes] = useState(false);

    useEffect(() => {
        let isInView = false;
        const update = () => setIsVisible(isInView && !document.hidden);
        // This is also never in view with high contrast, which hides it.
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
        if (canMove && isVisible) {
            loadLayers(resolvedAppearance).then(
                () => setLayers({ ...loadedLayers }),
                () => {},
            );
        }
    }, [canMove, isVisible, resolvedAppearance]);

    /** Put the other scene on the page as well, so that one can fade into the other. */
    const prepareChange = useCallback(async () => {
        const other = document.documentElement.classList.contains('dark')
            ? 'light'
            : 'dark';
        await (canMove ? loadLayers(other) : loadPicture(other));
        setLayers({ ...loadedLayers });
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
                {(['light', 'dark'] as const).map((theme) => (
                    <div
                        key={theme}
                        data-scene={theme}
                        data-paused={
                            isVisible && theme === resolvedAppearance
                                ? undefined
                                : ''
                        }
                    >
                        {canMove && layers[theme] ? (
                            <div
                                dangerouslySetInnerHTML={{
                                    __html: layers[theme],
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
                ))}
            </div>
            <div className="@container pointer-events-none absolute inset-x-0 top-0 h-30 in-data-[contrast=high]:hidden forced-colors:hidden">
                {/* The places of the sun and the moon in the drawings. */}
                <ThemeSwitch
                    onPointerEnter={prepareAhead}
                    onFocus={prepareAhead}
                    className="group pointer-events-auto absolute top-8 left-[77%] size-11 -translate-1/2 cursor-pointer rounded-full hover:bg-transparent hover:outline-none! @max-[850px]:top-7 @max-[850px]:left-[74%] @max-[670px]:top-[25px] @max-[670px]:left-[76%] @max-[570px]:top-6 @max-[570px]:left-[77%] @max-[380px]:top-[23px] @max-[380px]:left-[80%] dark:hover:bg-transparent"
                >
                    <SunAndMoon className="@max-[850px]:scale-87 @max-[670px]:scale-80 @max-[570px]:scale-77 @max-[380px]:scale-69" />
                </ThemeSwitch>
            </div>
        </>
    );
}
