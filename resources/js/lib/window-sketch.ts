import type { ResolvedAppearance } from '@/hooks/use-appearance';
import type { Line, Place, Wash } from '@/lib/pencil';
import { createLine, pencils } from '@/lib/pencil';

/** Lines of the harbor in the banner. Each part has its own point that it is placed from, like in the picture. */
export type BannerSketch = Record<
    'hills' | 'isles' | 'sail' | 'east',
    number[][]
>;

type Timing = { start: number; duration: number };

/** Where the picture puts its parts: the same numbers as in the styles of banner.svg. Shifts are parts of the width and pixels. */
const layouts = [
    { above: 1040, isles: [0, 0, 1], sail: [0, 0, 1], east: [0, 0, 1] },
    { above: 850, isles: [0.03, 0, 0.78], sail: [0, 0, 1], east: [0, 0, 0.91] },
    {
        above: 670,
        isles: [0.04, 0, 0.68],
        sail: [-0.03, 0, 0.87],
        east: [0, 0, 0.8],
    },
    {
        above: 570,
        isles: [-0.05, 0, 0.59],
        sail: [-0.09, 3, 0.78],
        east: [0, 0, 0.72],
    },
    {
        above: 380,
        isles: [-0.07, 5, 0.5],
        sail: [-0.09, 10, 0.65],
        east: [0.02, 0, 0.63],
    },
    {
        above: 0,
        isles: [-0.07, 5, 0.5],
        sail: [-0.09, 10, 0.65],
        east: [0.035, 0, 0.54],
    },
];
const origins = {
    isles: { x: 0.42, y: 94 },
    sail: { x: 0.64, y: 99 },
    east: { x: 1, y: 120 },
};

/** The same numbers each time, so that the drawing does not depend on luck. */
function createRandom(seed: number): () => number {
    let state = seed;

    return () => {
        state = (state * 16807) % 2147483647;

        return state / 2147483647;
    };
}

/** A straight line by hand is never quite straight. */
function drawStraight(
    from: Place,
    to: Place,
    random: () => number,
    wobble = 0.7,
): Place[] {
    const steps = Math.max(
        1,
        Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 28),
    );

    return Array.from({ length: steps + 1 }, (_, index) => {
        const part = index / steps;
        const shake = () => (random() - 0.5) * 2 * wobble;

        return [
            from[0] + (to[0] - from[0]) * part + shake(),
            from[1] + (to[1] - from[1]) * part + shake(),
        ] as const;
    });
}

/** Four lines that cross a little at the corners. */
function drawBox(
    { left, top, right, bottom }: DOMRect,
    random: () => number,
): Place[][] {
    const over = 1.5;

    return [
        drawStraight([left - over, top], [right + over, top], random),
        drawStraight([right, top - over], [right, bottom + over], random),
        drawStraight([right + over, bottom], [left - over, bottom], random),
        drawStraight([left, bottom + over], [left, top - over], random),
    ];
}

/** The four sides of a sheet, each with the round corner that follows it. */
function drawRoundBox(
    { left, top, right, bottom }: DOMRect,
    radius: number,
    random: () => number,
): Place[][] {
    const corner = (x: number, y: number, from: number): Place[] =>
        Array.from({ length: 7 }, (_, index) => {
            const angle = (from + index / 6) * (Math.PI / 2);

            return [
                x + Math.cos(angle) * radius,
                y + Math.sin(angle) * radius,
            ] as const;
        });
    const start = { x: left + radius, y: top + radius };
    const end = { x: right - radius, y: bottom - radius };

    return [
        [
            ...drawStraight([start.x, top], [end.x, top], random),
            ...corner(end.x, start.y, -1),
        ],
        [
            ...drawStraight([right, start.y], [right, end.y], random),
            ...corner(end.x, end.y, 0),
        ],
        [
            ...drawStraight([end.x, bottom], [start.x, bottom], random),
            ...corner(start.x, end.y, 1),
        ],
        [
            ...drawStraight([left, end.y], [left, start.y], random),
            ...corner(start.x, start.y, 2),
        ],
    ];
}

/** Words that nobody can read yet: a quick wave for each of them. */
function drawWords(rect: DOMRect, random: () => number): Place[][] {
    const words: Place[][] = [];
    const height = Math.min(rect.height, 44) * 0.2;
    const middle = rect.top + rect.height * 0.54;
    let x = rect.left;

    while (x < rect.right - 4) {
        const end = Math.min(rect.right, x + height * (6 + random() * 9));
        const word: Place[] = [];
        let side = 1;

        for (; x < end; x += height * (0.55 + random() * 0.5)) {
            word.push([x, middle + side * height * (0.35 + random() * 0.65)]);
            side = -side;
        }

        if (word.length > 2) {
            words.push(word);
        }

        x += height * 1.4;
    }

    return words;
}

/** Where the text of an element is, without the empty space around it. */
function findText(element: Element): DOMRect[] {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const rects: DOMRect[] = [];

    while (walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        rects.push(
            ...[...range.getClientRects()].filter(({ width }) => width > 6),
        );
    }

    // A count or the next part of a sentence belongs to the same line.
    return rects.reduce<DOMRect[]>((lines, rect) => {
        const last = lines.at(-1);

        if (
            last &&
            Math.abs(last.top - rect.top) < 4 &&
            rect.left - last.right < 24
        ) {
            lines[lines.length - 1] = new DOMRect(
                last.left,
                last.top,
                rect.right - last.left,
                last.height,
            );
        } else {
            lines.push(rect);
        }

        return lines;
    }, []);
}

function move(rect: DOMRect, origin: DOMRect): DOMRect {
    return new DOMRect(
        rect.left - origin.left,
        rect.top - origin.top,
        rect.width,
        rect.height,
    );
}

function createDrawer(theme: ResolvedAppearance, seed: number) {
    const random = createRandom(seed);
    const lines: Line[] = [];

    return {
        random,
        lines,
        add: (
            places: readonly Place[],
            timing: Timing,
            color = 2,
            width = 1.4,
            opacity = 0.75,
        ): void => {
            lines.push(
                createLine(places, {
                    color: pencils[theme][color],
                    width,
                    opacity,
                    ...timing,
                }),
            );
        },
    };
}

/** The words of a part of the window, which take turns. */
function addWords(
    drawer: ReturnType<typeof createDrawer>,
    element: Element,
    origin: DOMRect,
    { start, duration }: Timing,
): void {
    for (const rect of findText(element)) {
        const words = drawWords(move(rect, origin), drawer.random);
        words.forEach((word, index) =>
            drawer.add(
                word,
                {
                    start: start + (index / words.length) * duration,
                    duration: duration / words.length,
                },
                rect.height > 30 ? 1 : 2,
                rect.height > 30 ? 2 : 1.2,
                rect.height > 30 ? 0.85 : 0.6,
            ),
        );
    }
}

function addBanner(
    drawer: ReturnType<typeof createDrawer>,
    banner: DOMRect,
    sketch: BannerSketch,
): void {
    const { width } = banner;
    const layout = layouts.find(({ above }) => width > above)!;
    const pair = (values: number[], place: (x: number, y: number) => Place) =>
        Array.from({ length: values.length / 2 }, (_, index) =>
            place(values[index * 2], values[index * 2 + 1]),
        );
    // The title is on the left, where the picture fades away.
    const isFree = ([x]: Place) => x > banner.left + width * 0.43;

    sketch.hills.forEach((values, index) => {
        const places = pair(values, (x, y) => [
            banner.left + (x / 1920) * width,
            banner.top + y,
        ]).filter(isFree);

        if (places.length > 1) {
            drawer.add(
                places,
                { start: 620 + index * 110, duration: 480 },
                0,
                1.2,
                0.65,
            );
        }
    });

    (['isles', 'sail', 'east'] as const).forEach((part, order) => {
        const origin = origins[part];
        const [shiftX, shiftY, scale] = layout[part];

        sketch[part].forEach((values, index, all) => {
            drawer.add(
                pair(values, (x, y) => [
                    banner.left + width * (origin.x + shiftX) + x * scale,
                    banner.top + origin.y + shiftY + (y - origin.y) * scale,
                ]),
                {
                    start: 820 + order * 90 + (index / all.length) * 420,
                    duration: 240,
                },
                part === 'isles' ? 2 : index % 5 === 4 ? 4 : 1,
                1.1,
                0.8,
            );
        });
    });
}

/** A circle that does not quite meet its start. */
function drawCircle({ left, top, width, height }: DOMRect): Place[] {
    return Array.from({ length: 27 }, (_, index) => {
        const angle = -2 + (index / 25) * Math.PI * 2;
        const radius = (width / 2) * (0.86 + index * 0.0012);

        return [
            left + width / 2 + Math.cos(angle) * radius,
            top + height / 2 + Math.sin(angle) * radius,
        ] as const;
    });
}

/**
 * Draw the frame of the window in the front page with its banner. Parts of it say with `data-pencil` how they look on paper.
 */
export function sketchFrame(
    frame: HTMLElement,
    banner: BannerSketch,
    theme: ResolvedAppearance,
): { lines: Line[]; washes: Wash[] } {
    const origin = frame.getBoundingClientRect();
    const drawer = createDrawer(theme, 4711);
    const { random, add } = drawer;
    const outline = drawRoundBox(
        new DOMRect(0.75, 0.75, origin.width - 1.5, origin.height - 1.5),
        parseFloat(getComputedStyle(frame).borderTopLeftRadius),
        random,
    );
    outline.forEach((side, index) =>
        add(side, { start: 420 + index * 130, duration: 420 }, 1, 1.5, 0.85),
    );

    for (const element of frame.querySelectorAll<HTMLElement>(
        '[data-pencil]',
    )) {
        const rect = move(element.getBoundingClientRect(), origin);

        if (rect.width === 0) {
            continue;
        }

        const kinds = element.dataset.pencil!.split(' ');
        const start = 700 + Math.min(1, rect.top / 420) * 420;

        if (kinds.includes('banner')) {
            addBanner(drawer, rect, banner);
        }

        if (kinds.includes('box')) {
            drawBox(rect, random).forEach((side, index) =>
                add(side, { start: start + index * 60, duration: 160 }),
            );
        }

        if (kinds.includes('words')) {
            addWords(drawer, element, origin, {
                start: start + 120,
                duration: 260,
            });
        }

        const edges = {
            top: [
                [rect.left, rect.top],
                [rect.right, rect.top],
            ],
            right: [
                [rect.right, rect.top],
                [rect.right, rect.bottom],
            ],
            bottom: [
                [rect.left, rect.bottom],
                [rect.right, rect.bottom],
            ],
        } satisfies Record<string, Place[]>;

        for (const [side, [from, to]] of Object.entries(edges)) {
            if (kinds.includes(side)) {
                add(drawStraight(from, to, random), { start, duration: 360 });
            }
        }
    }

    for (const light of frame.querySelectorAll(
        theme === 'dark' ? '.banner-sky .moon' : '.banner-sky .sun',
    )) {
        add(
            drawCircle(move(light.getBoundingClientRect(), origin)),
            { start: 1000, duration: 300 },
            4,
            1.3,
            0.9,
        );
    }

    const { width } = origin;

    // The color starts at the lighthouse in the banner, like in the painting. Each place starts when the color has almost reached it.
    const washes = (
        [
            [0, 0.93, 70, 0.34, 1.7, 1300],
            [1, 0.66, 80, 0.34, 1.6, 1550],
            [2, 0.86, 170, 0.34, 1.9, 1640],
            [2, 0.4, 80, 0.34, 1.7, 1740],
            [0, 0.56, 190, 0.36, 2, 1760],
            [2, 0.8, 320, 0.4, 2.2, 1860],
            [1, 0.26, 200, 0.36, 2, 1860],
            [0, 0.12, 90, 0.3, 1.8, 1880],
            [1, 0.4, 350, 0.44, 2.2, 1900],
            [0, 0.08, 360, 0.34, 2.2, 1940],
        ] as const
    ).map(([blot, x, y, reach, scaleY, start]) => ({
        blot,
        x: x * width,
        y,
        scaleX: Math.max(1.4, (reach * width) / 100),
        scaleY,
        start,
        duration: 820,
    }));

    return { lines: drawer.lines, washes };
}

/** Draw a part of the list: waves for its words, and the line above it. */
export function sketchRow(
    row: HTMLElement,
    theme: ResolvedAppearance,
    duration: number,
): Line[] {
    const origin = row.getBoundingClientRect();
    const drawer = createDrawer(theme, 97 + Math.round(origin.width));
    const texts = [...row.querySelectorAll('p')];

    texts.forEach((text, index) =>
        addWords(drawer, text, origin, {
            start: (index / texts.length) * duration * 0.6,
            duration: duration * 0.4,
        }),
    );

    if (row.dataset.row === 'line') {
        drawer.add(drawStraight([0, 0.5], [origin.width, 0.5], drawer.random), {
            start: 0,
            duration: duration * 0.7,
        });
    }

    return drawer.lines;
}
