import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { onAppearanceChange } from '@/hooks/use-appearance';
import { isReady, nextFrames } from '@/hooks/use-scene-change';

const leaving = { duration: 160, easing: 'ease-out' };
const arriving = { duration: 640, delay: 120, easing: 'ease-in-out' };

let rest: number | undefined;
/** Whether the device could not keep up with the last change. */
let isSlow = false;

/** Look at how many frames the device manages during a change. Below 40 a second, the next one is a plain fade. */
function watchSpeed(duration: number): void {
    const start = performance.now();
    let frames = 0;

    const count = (now: number) => {
        frames++;

        if (now - start < duration) {
            requestAnimationFrame(count);
        } else if (!document.hidden) {
            isSlow = (frames * 1000) / (now - start) < 40;
        }
    };
    requestAnimationFrame(count);
}

function findOnScreen(selector: string): HTMLElement[] {
    return [...document.querySelectorAll<HTMLElement>(selector)].filter(
        (element) => {
            const { top, bottom } = element.getBoundingClientRect();

            return bottom > 0 && top < window.innerHeight;
        },
    );
}

/** The pictures of the other theme are hidden, so the browser has not loaded them yet. Only those on the screen are needed. */
async function loadPictures(theme: ResolvedAppearance): Promise<void> {
    const scenes = findOnScreen('.landing .day-and-night');
    const pictures = findOnScreen('.landing [data-theme]')
        .map((element) => element.parentElement!)
        .concat(scenes)
        .flatMap((element) => [
            ...element.querySelectorAll<HTMLImageElement>(
                `[data-theme='${theme}'] img`,
            ),
        ]);

    await Promise.all(
        [...new Set(pictures)].map((image) => {
            image.loading = 'eager';

            return image.decode();
        }),
    );

    // Until the next change, these keep both themes on the page, so that one can fade into the other.
    for (const scene of document.querySelectorAll('.landing .day-and-night')) {
        scene.toggleAttribute(
            'data-ready',
            scenes.includes(scene as HTMLElement),
        );
    }
}

/** Load the pictures as soon as someone is about to change the theme. */
export function prepareThemeFade(): void {
    loadPictures(
        document.documentElement.classList.contains('dark') ? 'light' : 'dark',
    ).catch(() => {});
}

/**
 * Change the theme while the text is out of sight for a moment. The paintings and the plain backgrounds fade by themselves. Only opacity and transforms change, because the browser would have to draw everything else again in every frame.
 */
async function fadeTheme(apply: () => void): Promise<void> {
    const root = document.documentElement;
    // The window keeps its place, so a plain cover hides what is in it. On a slow device, the whole page goes out of sight instead and nothing else moves.
    const isPlain = isSlow;
    const parts = isPlain
        ? findOnScreen('.landing').map((part) => ({ part, shown: 1 }))
        : [
              ...findOnScreen('[data-dims]').map((part) => ({
                  part,
                  shown: 1,
              })),
              ...findOnScreen("[data-ground='card']").map((part) => ({
                  part,
                  shown: 0,
              })),
          ];
    root.toggleAttribute('data-theme-plain', isPlain);
    const left = parts.map(({ part, shown }) =>
        part.animate({ opacity: 1 - shown }, { ...leaving, fill: 'forwards' }),
    );
    // The boats and birds wait, which leaves more time for the fade.
    root.dataset.themeChanging = '';
    await Promise.all(left.map((animation) => animation.finished));

    root.dataset.themeFading = '';
    flushSync(apply);

    if (!isPlain) {
        watchSpeed(900);
    }

    for (const { part, shown } of parts) {
        part.animate(
            { opacity: [1 - shown, shown] },
            { ...arriving, fill: 'backwards' },
        );
    }

    left.forEach((animation) => animation.cancel());
    void nextFrames().then(() => {
        delete root.dataset.themeFading;
        delete root.dataset.themePlain;
    });
    clearTimeout(rest);
    rest = window.setTimeout(() => delete root.dataset.themeChanging, 1200);
}

/** Fade the page from one theme to the other, once its pictures are there. */
export function useThemeFade(): void {
    useEffect(() => {
        let isMounted = true;
        let isWaiting = false;

        const stop = onAppearanceChange(async ({ to, apply }) => {
            if (
                document.hidden ||
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ) {
                apply();
            } else if (!isWaiting) {
                isWaiting = true;
                await isReady(loadPictures(to));
                await nextFrames();

                if (isMounted) {
                    await fadeTheme(apply);
                }

                isWaiting = false;
            }
        });

        return () => {
            isMounted = false;
            stop();
        };
    }, []);
}
