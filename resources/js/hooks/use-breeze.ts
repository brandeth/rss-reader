import type { RefObject } from 'react';
import { useEffect } from 'react';

const seconds = 10;
const frame = 1000 / 30;

/** The curtain in pixels of the painting. The breeze moves it to both sides, and most of all at the bottom. */
const painting = 1254;
const left = 150;
const height = 820;
const sway = 14.5;

type Layers = {
    size: number;
    wall: HTMLCanvasElement;
    curtain: HTMLCanvasElement;
    plant: HTMLCanvasElement;
};

/** Make a picture as large as it is on the screen once, so that it does not have to be resized for every frame. */
function resize(image: HTMLImageElement, scale: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(image.naturalWidth * scale);
    canvas.height = Math.ceil(image.naturalHeight * scale);
    const context = canvas.getContext('2d')!;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
        image,
        0,
        0,
        image.naturalWidth * scale,
        image.naturalHeight * scale,
    );

    return canvas;
}

function prepare(canvas: HTMLCanvasElement, layers?: Layers): Layers {
    const size = Math.min(
        painting,
        Math.ceil(
            Math.max(canvas.clientWidth, canvas.clientHeight) *
                window.devicePixelRatio,
        ),
    );

    if (layers?.size === size) {
        return layers;
    }

    canvas.width = size;
    canvas.height = size;
    const [wall, curtain, plant] = [...canvas.querySelectorAll('img')].map(
        (image) => resize(image, size / painting),
    );

    return { size, wall, curtain, plant };
}

function draw(
    canvas: HTMLCanvasElement,
    { size, wall, curtain, plant }: Layers,
    time: number,
): void {
    const context = canvas.getContext('2d')!;
    const scale = size / painting;
    const x = Math.round(left * scale);
    const turn = (time / 1000 / seconds) * 2 * Math.PI;
    // It starts as still as the painting.
    const strength = sway * scale * Math.min(1, time / 3000);

    context.clearRect(0, 0, size, Math.ceil(height * scale) + 1);
    context.drawImage(wall, x, 0);

    for (let y = 0; y < curtain.height; y += 2) {
        const depth = y / curtain.height;
        const wave =
            0.72 * Math.sin(turn - 1.5 * depth) +
            0.38 * Math.sin(2 * turn - 3.15 * depth + 1);
        const rows = Math.min(2, curtain.height - y);

        context.drawImage(
            curtain,
            0,
            y,
            curtain.width,
            rows,
            x + strength * depth ** 1.4 * wave,
            y,
            curtain.width,
            rows,
        );
    }

    context.drawImage(plant, x, 0);
}

/** Let a breeze move the curtain in every canvas of a scene. They share one clock, so the curtain stays in place when the theme changes. */
export function useBreeze(
    ref: RefObject<HTMLElement | null>,
    canMove: boolean,
): void {
    useEffect(() => {
        const scene = ref.current;

        if (!scene || !canMove) {
            return;
        }

        const layers = new Map<HTMLCanvasElement, Layers>();
        let request = 0;
        let last = 0;
        let time = 0;

        function update(now: number): void {
            request = requestAnimationFrame(update);

            if (now - last < frame - 2) {
                return;
            }

            // After a pause, it goes on from where it was.
            const passed = Math.min(now - last, 100);
            last = now;
            let hasDrawn = false;

            for (const canvas of scene!.querySelectorAll('canvas')) {
                const images = [...canvas.querySelectorAll('img')];

                if (!canvas.checkVisibility({ visibilityProperty: true })) {
                    continue;
                }

                images.forEach((image) => (image.loading = 'eager'));

                if (
                    images.every(
                        (image) => image.complete && image.naturalWidth,
                    )
                ) {
                    const prepared = prepare(canvas, layers.get(canvas));
                    layers.set(canvas, prepared);
                    draw(canvas, prepared, time);
                    hasDrawn = true;
                }
            }

            time += hasDrawn ? passed : 0;
        }

        const observer = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(request);

            if (entry.isIntersecting) {
                request = requestAnimationFrame(update);
            }
        });
        observer.observe(scene);

        return () => {
            observer.disconnect();
            cancelAnimationFrame(request);
        };
    }, [ref, canMove]);
}
