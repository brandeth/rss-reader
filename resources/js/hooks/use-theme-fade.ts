import { useEffect } from 'react';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { onAppearanceChange } from '@/hooks/use-appearance';
import { fadePage, isReady, nextFrames } from '@/hooks/use-scene-change';

/** The pictures of the other theme are hidden, so the browser has not loaded them yet. Only those near the screen are needed. */
async function loadPictures(theme: ResolvedAppearance): Promise<void> {
    const pictures = [
        ...document.querySelectorAll<HTMLElement>(`[data-theme='${theme}']`),
    ].filter((picture) => {
        const { top, bottom } = picture.parentElement!.getBoundingClientRect();

        return bottom > 0 && top < window.innerHeight;
    });

    await Promise.all(
        pictures
            .flatMap((picture) => [...picture.querySelectorAll('img')])
            .map((image) => {
                image.loading = 'eager';

                return image.decode();
            }),
    );

    // From now on, these keep both themes on the page, so that one can fade into the other.
    for (const picture of pictures) {
        picture.closest('.day-and-night')?.setAttribute('data-ready', '');
    }
}

/** Load the pictures as soon as someone is about to change the theme. */
export function prepareThemeFade(): void {
    loadPictures(
        document.documentElement.classList.contains('dark') ? 'light' : 'dark',
    ).catch(() => {});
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
    }, []);
}
