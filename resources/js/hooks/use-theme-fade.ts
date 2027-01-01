import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { onAppearanceChange } from '@/hooks/use-appearance';
import { isReady, nextFrames } from '@/hooks/use-scene-change';
import { afterEntrance, endEntrance } from '@/lib/landing-entrance';

/** Long enough for most connections, because the sun cannot set without the painting of the night. */
const longestWait = 1500;

let rest: number | undefined;
/** Whether the device could not keep up with the last change. */
let isSlow = false;

/** Look at how many frames the device manages during a change. Below 55 a second, the next ones leave out the glow. */
function watchSpeed(duration: number): void {
    const start = performance.now();
    let frames = 0;

    const count = (now: number) => {
        frames++;

        if (now - start < duration) {
            requestAnimationFrame(count);
        } else if (!document.hidden) {
            isSlow = (frames * 1000) / (now - start) < 55;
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

function otherTheme(): ResolvedAppearance {
    return document.documentElement.classList.contains('dark')
        ? 'light'
        : 'dark';
}

/** The pictures of the other theme are hidden, so the browser has not loaded them yet. Only those on the screen are needed. */
function findPictures(theme: ResolvedAppearance): HTMLImageElement[] {
    return findOnScreen('.landing :is(.day-and-night, [data-theme])')
        .map((element) => element.closest('.day-and-night') ?? element)
        .map((element) =>
            element.matches('[data-theme]') ? element.parentElement! : element,
        )
        .flatMap((element) => [
            ...element.querySelectorAll<HTMLImageElement>(
                `[data-theme='${theme}'] img`,
            ),
        ])
        .filter((image, index, images) => images.indexOf(image) === index);
}

function decode(images: HTMLImageElement[]): Promise<unknown> {
    return Promise.all(
        images.map((image) => {
            image.loading = 'eager';

            return image.decode();
        }),
    );
}

async function loadPictures(theme: ResolvedAppearance): Promise<void> {
    const scenes = new Set(findOnScreen('.landing .day-and-night'));

    // Until the next change, these keep both themes on the page, so that one can fade into the other.
    for (const scene of document.querySelectorAll<HTMLElement>(
        '.landing .day-and-night',
    )) {
        if (!scenes.has(scene)) {
            delete scene.dataset.ready;
        }
    }

    // One picture that fails or takes long does not hold back the sunset of another one.
    await Promise.allSettled([
        decode(findPictures(theme)),
        ...[...scenes].map(async (scene) => {
            await decode([
                ...scene.querySelectorAll<HTMLImageElement>(
                    `[data-theme='${theme}'] img`,
                ),
            ]);
            scene.dataset.ready = '';
        }),
    ]);
}

/** Load the pictures as soon as someone is about to change the theme. */
export function prepareThemeFade(): void {
    void loadPictures(otherTheme());
}

/** What a theme changes about an element. */
const look = [
    'color',
    'background-color',
    'background-image',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'fill',
    'stroke',
    'display',
    'visibility',
    'opacity',
    'transform',
];

function keepLook(original: Element, copy: HTMLElement): void {
    const style = getComputedStyle(original);

    for (const property of look) {
        copy.style.setProperty(
            property,
            style.getPropertyValue(property),
            'important',
        );
    }

    copy.style.setProperty('transition', 'none', 'important');
    copy.removeAttribute('id');
    // Only one of the questions with the same name can be open.
    copy.removeAttribute('name');

    if (style.display !== 'none') {
        [...original.children].forEach((child, index) =>
            keepLook(child, copy.children[index] as HTMLElement),
        );
    }
}

/** Make a picture of a part of the page that keeps the colors of this moment, for the same place. */
function copyPart(part: HTMLElement): HTMLElement {
    const copy = part.cloneNode(true) as HTMLElement;
    keepLook(part, copy);
    // It fades away itself.
    copy.style.removeProperty('opacity');
    copy.removeAttribute('data-blends');
    copy.ariaHidden = 'true';
    copy.inert = true;
    const { width, height } = part.getBoundingClientRect();
    Object.assign(copy.style, {
        position: 'absolute',
        zIndex: getComputedStyle(part).zIndex,
        top: `${part.offsetTop}px`,
        left: `${part.offsetLeft}px`,
        width: `${width}px`,
        height: `${height}px`,
        minHeight: '0',
        maxWidth: 'none',
        margin: '0',
        boxShadow: 'none',
        pointerEvents: 'none',
    });

    return copy;
}

/** The offsets are whole pixels, but a part can start between two of them. Without this, the new colors would show along one side. */
function alignCopies(parts: HTMLElement[], copies: HTMLElement[]): void {
    const shifts = parts.map((part, index) => {
        const original = part.getBoundingClientRect();
        const copy = copies[index].getBoundingClientRect();

        return { x: original.left - copy.left, y: original.top - copy.top };
    });

    shifts.forEach(({ x, y }, index) => {
        copies[index].style.left = `${parts[index].offsetLeft + x}px`;
        copies[index].style.top = `${parts[index].offsetTop + y}px`;
    });
}

/**
 * Change the theme below a copy of the text and the small pictures, which fades away. The paintings and the plain backgrounds fade by themselves. Only opacity and transforms change, because the browser would have to draw everything else again in every frame.
 */
function blendTheme(apply: () => void): void {
    const root = document.documentElement;
    const parts = findOnScreen('.landing [data-blends]');

    // The boats and birds wait, which leaves more time for the fade.
    root.dataset.themeChanging = '';
    root.toggleAttribute('data-theme-simple', isSlow);
    root.dataset.themeFading = '';

    const copies = parts.map(copyPart);
    parts.forEach((part, index) => part.after(copies[index]));
    alignCopies(parts, copies);
    flushSync(apply);

    if (!isSlow) {
        watchSpeed(900);

        // The glow of the sunset.
        for (const dusk of findOnScreen('.landing [data-ready] .dusk')) {
            dusk.animate(
                { opacity: [0, 1, 0], easing: 'ease-in-out' },
                { duration: 900 },
            );
        }
    }

    for (const copy of copies) {
        const remove = () => copy.remove();
        copy.animate(
            // Halfway, the text is as light as what is behind it, so that part goes by quickly.
            { opacity: [1, 0.9, 0.1, 0], offset: [0, 0.36, 0.64, 1] },
            { duration: 900, fill: 'forwards' },
        ).finished.then(remove, remove);
    }

    void nextFrames().then(() => delete root.dataset.themeFading);
    clearTimeout(rest);
    rest = window.setTimeout(() => {
        delete root.dataset.themeChanging;
        delete root.dataset.themeSimple;
    }, 1200);
}

/** Fade the page from one theme to the other, once its pictures are there. */
export function useThemeFade(): void {
    useEffect(() => {
        let isMounted = true;
        let isWaiting = false;
        // A quiet moment after the page is there is a good time to download them, so that the sun can set at the first change too.
        let early: number | undefined;
        const stopWaiting = afterEntrance(() => {
            early = window.setTimeout(() => {
                findPictures(otherTheme()).forEach((image) => {
                    image.loading = 'eager';
                });
            }, 1500);
        });

        const stop = onAppearanceChange(async ({ to, apply }) => {
            if (
                document.hidden ||
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ) {
                apply();
            } else if (!isWaiting) {
                isWaiting = true;
                endEntrance();
                await isReady(loadPictures(to), longestWait);
                await nextFrames();

                if (isMounted) {
                    blendTheme(apply);
                }

                isWaiting = false;
            }
        });

        return () => {
            isMounted = false;
            stopWaiting();
            clearTimeout(early);
            stop();
        };
    }, []);
}
