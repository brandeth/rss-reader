import type { RefObject } from 'react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { onAppearanceChange } from '@/hooks/use-appearance';
import { loadParts } from '@/lib/scene';
import type { SceneTimeline } from '@/lib/scene-change';
import { createTimeline, readColors } from '@/lib/scene-change';

/** The scene only moves on large screens, and never when the device asks for reduced motion. */
export const canMoveQuery =
    '(min-width: 64rem) and (prefers-reduced-motion: no-preference)';

/** Nobody waits longer than this for pictures before the theme changes. */
const longestWait = 400;

/** The still picture of the other theme is hidden, so the browser has not loaded it yet. */
async function loadStill(theme: ResolvedAppearance): Promise<void> {
    const image = document.querySelector<HTMLImageElement>(
        `[data-still='${theme}'] img`,
    );

    if (image) {
        image.loading = 'eager';
        await image.decode();
    }
}

function loadForChange(to: ResolvedAppearance): Promise<unknown> {
    if (window.matchMedia(canMoveQuery).matches) {
        return loadParts(to);
    }

    return loadStill(to);
}

function otherTheme(): ResolvedAppearance {
    return document.documentElement.classList.contains('dark')
        ? 'light'
        : 'dark';
}

/** The scene is drawn ahead of time for this long. After that, it would only slow the page down. */
const preparedTime = 4000;

let drawAhead: (() => void) | null = null;

/** Load and draw the other scene as soon as someone is about to change the theme. */
export function prepareSceneChange(): void {
    loadForChange(otherTheme()).then(
        () => drawAhead?.(),
        () => {},
    );
}

/** Wait for what a change of the theme needs, but never for long. */
export function isReady(
    loading: Promise<unknown>,
    longest = longestWait,
): Promise<boolean> {
    return Promise.race([
        loading.then(
            () => true,
            () => false,
        ),
        wait(longest).then(() => false),
    ]);
}

function wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function nextFrames(): Promise<void> {
    return new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
}

export function fadePage(apply: () => void): void {
    if ('startViewTransition' in document) {
        document.startViewTransition(() => flushSync(apply));
    } else {
        apply();
    }
}

/**
 * Let the sun set or rise when someone changes the theme while the scene is in view. In other cases the page fades.
 */
export function useSceneChange(scene: RefObject<HTMLElement | null>): {
    isChanging: boolean;
    isPrepared: boolean;
} {
    const [isChanging, setIsChanging] = useState(false);
    const [isPrepared, setIsPrepared] = useState(false);

    useEffect(() => {
        let isWaiting = false;
        let isMounted = true;
        let goal: ResolvedAppearance = 'light';
        let timeline: SceneTimeline | null = null;
        let isPlaying = false;
        let preparedTimer = 0;

        const findParts = () => [
            ...(scene.current?.querySelectorAll<HTMLElement>('[data-part]') ??
                []),
        ];

        const canPlay = () =>
            window.matchMedia(canMoveQuery).matches &&
            document.documentElement.dataset.contrast !== 'high' &&
            findParts().length > 0 &&
            // The header covers the top of the page.
            scene.current!.getBoundingClientRect().bottom > 200;

        const keepPrepared = () => {
            window.clearTimeout(preparedTimer);
            preparedTimer = window.setTimeout(
                () => setIsPrepared(false),
                preparedTime,
            );
            setIsPrepared(true);
        };

        drawAhead = () => {
            if (canPlay()) {
                keepPrepared();
            }
        };

        const finish = () => {
            flushSync(() => {
                setIsChanging(false);
                // The pointer is probably still on the switch.
                keepPrepared();
            });
            // Only now, because the parts of both scenes show without it.
            timeline?.cancel();
            timeline = null;
        };

        const play = async (to: ResolvedAppearance, apply: () => void) => {
            const before = readColors();
            goal = to;
            isPlaying = false;
            flushSync(() => {
                setIsChanging(true);
                apply();
            });
            const after = readColors();
            timeline = createTimeline(
                findParts(),
                to === 'dark'
                    ? { light: before, dark: after }
                    : { light: after, dark: before },
                to === 'dark' ? 'light' : 'dark',
                finish,
            );
            // The parts of the other scene may have been added just now.
            await nextFrames();

            if (isMounted) {
                isPlaying = true;
                timeline.goTo(goal);
            }
        };

        const stop = onAppearanceChange(async ({ to, isChoice, apply }) => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                apply();
            } else if (timeline) {
                goal = to;
                apply();

                if (isPlaying) {
                    timeline.goTo(to);
                }
            } else if (!isWaiting) {
                isWaiting = true;
                const loaded = await isReady(loadForChange(to));
                isWaiting = false;

                if (!isMounted) {
                    return;
                }

                if (loaded && isChoice && canPlay()) {
                    void play(to, apply);
                } else {
                    fadePage(apply);
                }
            }
        });

        return () => {
            isMounted = false;
            drawAhead = null;
            window.clearTimeout(preparedTimer);
            timeline?.cancel();
            stop();
        };
    }, [scene]);

    return { isChanging, isPrepared };
}
