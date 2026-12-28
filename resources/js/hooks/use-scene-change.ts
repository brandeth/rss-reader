import type { RefObject } from 'react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { onAppearanceChange } from '@/hooks/use-appearance';
import { changingLayers, loadImage, loadImages, scenes } from '@/lib/scene';
import type { SceneTimeline } from '@/lib/scene-change';
import { createTimeline, readColors, resume, settle } from '@/lib/scene-change';

/** The scene only moves on large screens, and never when the device asks for reduced motion. */
export const canMoveQuery =
    '(min-width: 64rem) and (prefers-reduced-motion: no-preference)';

/** Nobody waits longer than this for pictures before the theme changes. */
const longestWait = 400;

export type SceneChange = {
    from: ResolvedAppearance;
    /** First the parts of the old scene come to rest, then the change plays, then the parts of the new scene appear behind it and it leaves. */
    phase: 'settling' | 'playing' | 'finishing' | 'leaving';
};

function loadForChange(to: ResolvedAppearance): Promise<unknown> {
    if (window.matchMedia(canMoveQuery).matches) {
        return Promise.all([
            loadImages(changingLayers),
            loadImages(scenes[to].layers),
        ]);
    }

    return loadImage(
        window.matchMedia('(min-width: 48rem)').matches
            ? scenes[to].wide
            : scenes[to].narrow,
    );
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

function isReady(loading: Promise<unknown>): Promise<boolean> {
    return Promise.race([
        loading.then(
            () => true,
            () => false,
        ),
        wait(longestWait).then(() => false),
    ]);
}

/** A little longer than the change takes to fade out. */
const leavingTime = 200;

function wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function nextFrames(): Promise<void> {
    return new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
}

function fadePage(apply: () => void): void {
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
    change: SceneChange | null;
    isPrepared: boolean;
} {
    const [change, setChange] = useState<SceneChange | null>(null);
    const [isPrepared, setIsPrepared] = useState(false);

    useEffect(() => {
        let isWaiting = false;
        let isMounted = true;
        let goal: ResolvedAppearance = 'light';
        let timeline: SceneTimeline | null = null;
        let isSettled = false;
        let turns = 0;
        let preparedTimer = 0;

        const find = (selector: string) => [
            ...(scene.current?.querySelectorAll<HTMLElement>(selector) ?? []),
        ];

        const isDecoded = (selector: string) =>
            Promise.all(
                find(selector)
                    .filter((part) => part instanceof HTMLImageElement)
                    .map((image) => image.decode().catch(() => {})),
            );

        const canPlay = () =>
            window.matchMedia(canMoveQuery).matches &&
            document.documentElement.dataset.contrast !== 'high' &&
            find('[data-moving]').length > 0 &&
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

        const finish = async (from: ResolvedAppearance) => {
            const turnsBefore = turns;
            flushSync(() => setChange({ from, phase: 'finishing' }));
            await isDecoded('[data-moving]');
            await nextFrames();

            // Someone may have turned the change around in the meantime.
            const isOver = () => isMounted && turns === turnsBefore;

            if (isOver()) {
                flushSync(() => setChange({ from, phase: 'leaving' }));
                await wait(leavingTime);
            }

            if (isOver()) {
                flushSync(() => {
                    setChange(null);
                    // The pointer is probably still on the switch.
                    keepPrepared();
                });
                // Only now, because the parts of both scenes show without it.
                timeline?.cancel();
                timeline = null;
            }
        };

        const play = async (to: ResolvedAppearance, apply: () => void) => {
            const from = to === 'dark' ? 'light' : 'dark';
            const before = readColors();
            goal = to;
            isSettled = false;
            flushSync(() => {
                setChange({ from, phase: 'settling' });
                apply();
            });
            const after = readColors();
            timeline = createTimeline(
                find('[data-part]'),
                to === 'dark'
                    ? { light: before, dark: after }
                    : { light: after, dark: before },
                from,
                () => void finish(from),
            );
            await Promise.all([
                settle(find('[data-moving]')),
                isDecoded('[data-part]'),
            ]);

            if (!isMounted) {
                return;
            }

            isSettled = true;

            if (goal === from) {
                resume(find('[data-moving]'));
                void finish(from);
            } else {
                flushSync(() => setChange({ from, phase: 'playing' }));
                timeline.goTo(goal);
            }
        };

        const stop = onAppearanceChange(async ({ to, isChoice, apply }) => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                apply();
            } else if (timeline) {
                goal = to;
                turns++;
                apply();

                if (isSettled) {
                    setChange(
                        (current) =>
                            current && { ...current, phase: 'playing' },
                    );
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

    return { change, isPrepared };
}
