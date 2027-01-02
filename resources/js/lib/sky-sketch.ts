import type { ResolvedAppearance } from '@/hooks/use-appearance';
import type { Line, Place } from '@/lib/pencil';
import { createLine, pencils } from '@/lib/pencil';

/** The edges of the cloud in cloud.webp and a few strokes inside, in parts of its size. */
const cloud = [
    [
        0.02, 0.98, 0.1, 0.78, 0.2, 0.67, 0.3, 0.53, 0.4, 0.34, 0.5, 0.2, 0.67,
        0.13,
    ],
    [
        0.05, 0.96, 0.17, 0.82, 0.3, 0.7, 0.42, 0.7, 0.52, 0.56, 0.64, 0.62,
        0.76, 0.5,
    ],
    [0.55, 0.37, 0.64, 0.34, 0.76, 0.29, 0.86, 0.17, 0.96, 0.15],
    [0.24, 0.66, 0.33, 0.56, 0.45, 0.38],
    [0.58, 0.52, 0.68, 0.46, 0.83, 0.34],
];
/** From the tip of one wing to the tip of the other, in parts of the size of the bird. */
const bird = [
    0.02, 0.4, 0.16, 0.24, 0.32, 0.36, 0.47, 0.84, 0.6, 0.48, 0.74, 0.24, 0.98,
    0.25,
];

function place(values: number[], rect: DOMRect, origin: DOMRect): Place[] {
    return Array.from(
        { length: values.length / 2 },
        (_, index) =>
            [
                rect.left - origin.left + values[index * 2] * rect.width,
                rect.top - origin.top + values[index * 2 + 1] * rect.height,
            ] as const,
    );
}

/**
 * Draw the sky behind the text. Its parts say with `data-pencil` what they are. The lines are paler than those of the painting, so that the text stays easy to read.
 */
export function sketchSky(
    canvas: HTMLCanvasElement,
    theme: ResolvedAppearance,
): Line[] {
    const origin = canvas.getBoundingClientRect();
    const find = (part: string) =>
        [
            ...canvas.parentElement!.querySelectorAll(
                `[data-theme='${theme}'] [data-pencil='${part}']`,
            ),
        ].map((element) => element.getBoundingClientRect());
    const lines: Line[] = [];
    const add = (
        places: Place[],
        color: number,
        width: number,
        opacity: number,
        start: number,
        duration: number,
    ) =>
        lines.push(
            createLine(places, {
                color: pencils[theme][color],
                width,
                opacity,
                start,
                duration,
            }),
        );

    find('cloud').forEach((rect, order) =>
        cloud.forEach((values, index) =>
            add(
                place(values, rect, origin),
                theme === 'light' ? 3 : 0,
                index < 3 ? 1.1 : 0.8,
                index < 3 ? 0.5 : 0.3,
                300 + order * 110 + index * 100,
                index < 3 ? 380 : 220,
            ),
        ),
    );
    find('bird').forEach((rect, order) =>
        add(place(bird, rect, origin), 1, 1.3, 0.75, 800 + order * 200, 300),
    );
    // A star is a tiny cross until its light is there.
    find('star').forEach((rect, order) => {
        const x = rect.left - origin.left + rect.width / 2;
        const y = rect.top - origin.top + rect.height / 2;
        const size = 1.2 + rect.width;
        const start = 300 + order * 65;
        add(
            [
                [x - size, y],
                [x + size, y],
            ],
            1,
            0.8,
            0.7,
            start,
            60,
        );
        add(
            [
                [x, y - size],
                [x, y + size],
            ],
            1,
            0.8,
            0.7,
            start + 50,
            60,
        );
    });

    return lines;
}
