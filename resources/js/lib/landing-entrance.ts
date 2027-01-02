import type { ResolvedAppearance } from '@/hooks/use-appearance';
import type { Place, Sheet } from '@/lib/pencil';
import {
    addPaper,
    clearSheet,
    createLine,
    createSheet,
    drawBlot,
    drawSheet,
    pencils,
} from '@/lib/pencil';
import { sketchSky } from '@/lib/sky-sketch';
import type { BannerSketch } from '@/lib/window-sketch';
import { sketchFrame, sketchRow } from '@/lib/window-sketch';

/** Times are in milliseconds from the start, and places are in pixels of the painting. */
type Sketch = {
    /** The outlines of a few ink blots, which are about 100 pixels from their center. */
    blots: number[][];
    washes: [
        blot: number,
        x: number,
        y: number,
        scaleX: number,
        scaleY: number,
        start: number,
        duration: number,
    ][];
    lines: SketchLine[];
    /** The moon is in another place, so this is only there by day. */
    sun: SketchLine[];
};

/** The first point is a place, and the others are steps from the one before. Both are in half pixels. */
type SketchLine = [
    color: number,
    width: number,
    opacity: number,
    start: number,
    duration: number,
    points: number[],
];

/** The width of the painting. */
const paintingWidth = 1536;
const fade = { start: 2150, duration: 600 };
/** When the articles that are on the screen already start. */
const firstRow = 1450;

const waiting = new Set<() => void>();
let finish: (() => void) | null = null;
let showRows: (() => void) | null = null;
let showColors: (() => void) | null = null;
let watchRows: (() => void) | null = null;

/** Run something that would slow down the entrance once it is over, or right away when there is none. */
export function afterEntrance(run: () => void): () => void {
    if (!document.documentElement.dataset.entrance) {
        run();

        return () => {};
    }

    waiting.add(run);

    return () => waiting.delete(run);
}

/** Whether the pencil is at work, which needs all the time of the browser. */
export function isDrawing(): boolean {
    return document.documentElement.dataset.entrance === 'play';
}

/** Show everything soon, such as when the theme is about to change. */
export function endEntrance(): void {
    finish?.();
    showRows?.();
}

function findSheets(): HTMLCanvasElement[] {
    return [
        ...document.querySelectorAll<HTMLCanvasElement>('.landing .entrance'),
    ];
}

/** Keep what the paper does not cover out of sight until the color gets there. Each part says when that is. */
function prepareColors(theme: ResolvedAppearance): void {
    const animations = [
        ...document.querySelectorAll<HTMLElement>('.landing [data-color]'),
    ]
        .filter((part) => {
            const scene = part.closest<HTMLElement>('[data-theme]');

            return !scene || scene.dataset.theme === theme;
        })
        .map((part) =>
            part.animate([{ opacity: 0 }, {}], {
                delay: Number(part.dataset.color),
                duration: 600,
                easing: 'ease-in-out',
                fill: 'backwards',
            }),
        );

    showColors = () => {
        showColors = null;

        for (const animation of animations) {
            const delay = Number(animation.effect!.getTiming().delay);
            animation.currentTime = Math.max(
                delay,
                Number(animation.currentTime),
            );
        }
    };
}

function close(): void {
    showColors = null;
    delete document.documentElement.dataset.entrance;

    for (const canvas of findSheets()) {
        clearSheet(canvas);
        canvas.style.removeProperty('height');
    }

    const runs = [...waiting];
    waiting.clear();
    runs.forEach((run) => run());
}

function readLine(
    [color, width, opacity, start, duration, values]: SketchLine,
    theme: ResolvedAppearance,
) {
    const places: Place[] = [];
    let x = 0;
    let y = 0;

    for (let index = 0; index < values.length; index += 2) {
        x += values[index] / 2;
        y += values[index + 1] / 2;
        places.push([x, y]);
    }

    return createLine(places, {
        color: pencils[theme][color],
        width,
        opacity,
        start,
        duration,
    });
}

/** Resolves with nothing when it takes too long. */
function inTime<T>(loading: Promise<T>, longest: number): Promise<T | null> {
    return Promise.race([
        loading.catch(() => null),
        new Promise<null>((resolve) =>
            setTimeout(() => resolve(null), longest),
        ),
    ]);
}

/**
 * Draw the painting with a pencil and let the color flow in. Each canvas is a sheet of paper over the finished page: the lines are drawn on it, and the color is what is below, where the paper is washed away.
 */
function play(sheets: Sheet[]): void {
    const canvases = findSheets();
    sheets.forEach(addPaper);
    document.documentElement.dataset.entrance = 'play';

    let start = 0;
    let last = 0;
    let slow = 0;
    let isFading = false;
    let isOver = false;

    const leave = (duration: number) => {
        if (!isFading) {
            isFading = true;
            const fades = canvases.map((canvas) =>
                canvas.animate(
                    { opacity: [1, 0] },
                    { duration, easing: 'ease-in-out', fill: 'forwards' },
                ),
            );
            void Promise.allSettled(fades.map(({ finished }) => finished)).then(
                () => {
                    isOver = true;
                    finish = null;
                    close();
                    fades.forEach((animation) => animation.cancel());
                },
            );
        }
    };
    finish = () => {
        leave(200);
        showColors?.();
    };

    const draw = (now: number) => {
        if (isOver) {
            return;
        }

        start ||= now;
        const time = now - start;
        // A device that cannot keep up gets the painting instead.
        slow = last && now - last > 30 ? slow + 1 : Math.max(0, slow - 0.5);
        last = now;
        sheets.forEach((sheet) => drawSheet(sheet, time));

        if (time > firstRow) {
            watchRows?.();
        }

        if (slow > 8) {
            leave(300);
            showColors?.();
            showRows?.();
        } else if (time > fade.start) {
            leave(fade.duration);
        }

        requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
}

/** Put the frame of the window on a sheet, if it is on the screen. */
function createFrame(
    canvas: HTMLCanvasElement,
    banner: BannerSketch,
    theme: ResolvedAppearance,
    blots: HTMLCanvasElement[],
): Sheet | null {
    const { top, width } = canvas.getBoundingClientRect();

    if (width === 0 || top >= window.innerHeight) {
        canvas.style.height = '0';

        return null;
    }

    return createSheet(canvas, width, {
        ...sketchFrame(canvas.parentElement!, banner, theme),
        blots,
    });
}

/** Put the lines of the sky on a sheet without paper, because the sky below is plain. Only phones have it. */
function createSky(
    canvas: HTMLCanvasElement,
    theme: ResolvedAppearance,
): Sheet | null {
    return canvas.clientWidth === 0
        ? null
        : createSheet(canvas, canvas.clientWidth, {
              lines: sketchSky(canvas, theme),
              washes: [],
              blots: [],
          });
}

/** Write one row of the list, and then let its text appear. */
function writeRow(row: HTMLElement): void {
    const duration = 380;
    const theme = document.documentElement.classList.contains('dark')
        ? 'dark'
        : 'light';
    const canvas = document.createElement('canvas');
    canvas.className = 'row-sheet';
    row.append(canvas);
    const sheet = createSheet(canvas, canvas.clientWidth, {
        lines: sketchRow(row, theme, duration),
        washes: [],
        blots: [],
    });
    let start = 0;

    const draw = (now: number) => {
        start ||= now;

        if (sheet && canvas.isConnected && now - start < duration) {
            drawSheet(sheet, now - start);
            requestAnimationFrame(draw);

            return;
        }

        if (sheet) {
            drawSheet(sheet, duration);
        }

        delete row.dataset.hidden;
        const remove = () => canvas.remove();
        canvas
            .animate(
                { opacity: [1, 0] },
                { duration: 350, easing: 'ease-in-out', fill: 'forwards' },
            )
            .finished.then(remove, remove);
    };
    requestAnimationFrame(draw);
}

/** Hide the articles until someone sees them, and then write them one after the other. */
function prepareRows(): void {
    const rows = [
        ...document.querySelectorAll<HTMLElement>('.landing [data-row]'),
    ];
    const queue: HTMLElement[] = [];
    let timer: number | undefined;

    const writeNext = () => {
        const row = queue.shift();
        timer = row && window.setTimeout(writeNext, 110);

        if (row?.isConnected && 'hidden' in row.dataset) {
            writeRow(row);
        }
    };
    const observer = new IntersectionObserver(
        (entries) => {
            for (const { target, isIntersecting } of entries) {
                if (isIntersecting) {
                    observer.unobserve(target);
                    queue.push(target as HTMLElement);
                }
            }

            timer ??= window.setTimeout(writeNext);
        },
        { threshold: 0.4 },
    );
    rows.forEach((row) => (row.dataset.hidden = ''));
    watchRows = () => {
        watchRows = null;
        rows.forEach((row) => observer.observe(row));
    };

    showRows = () => {
        showRows = null;
        watchRows = null;
        clearTimeout(timer);
        observer.disconnect();
        rows.forEach((row) => delete row.dataset.hidden);
    };
}

async function load<T>(url: string): Promise<T> {
    const response = await fetch(url);

    return response.json() as Promise<T>;
}

/** Start the entrance once the painting is there. The page decides before it shows anything whether there is one. */
export function startEntrance(
    canvas: HTMLCanvasElement,
    urls: { painting: string; banner: string },
): () => void {
    const root = document.documentElement;
    let isCancelled = false;

    if (root.dataset.entrance !== 'wait') {
        return () => {};
    }

    const theme = root.classList.contains('dark') ? 'dark' : 'light';
    const pictures = canvas.parentElement!.querySelectorAll<HTMLImageElement>(
        `[data-theme='${theme}']:not(.details) img, .${theme === 'dark' ? 'moon' : 'sun'}`,
    );
    const loading = Promise.all([
        load<Sketch>(urls.painting),
        load<BannerSketch>(urls.banner),
        ...[...pictures].map((image) => image.decode()),
    ]);

    void inTime(loading, 2500).then((loaded) => {
        if (isCancelled) {
            return;
        }

        try {
            sessionStorage.setItem('landing-entrance', 'seen');
        } catch {
            // It plays again at the next visit.
        }

        const { bottom, height } = canvas.getBoundingClientRect();

        // It would be over before anyone scrolls back to it.
        if (!loaded || height === 0 || bottom <= 0) {
            close();

            return;
        }

        const [sketch, banner] = loaded;
        const blots = sketch.blots.map(drawBlot);
        const painting = createSheet(canvas, paintingWidth, {
            lines: [
                ...sketch.lines,
                ...(theme === 'light' ? sketch.sun : []),
            ].map((line) => readLine(line, theme)),
            washes: sketch.washes.map(
                ([blot, x, y, scaleX, scaleY, start, duration]) => ({
                    blot,
                    x,
                    y,
                    scaleX,
                    scaleY,
                    start,
                    duration,
                }),
            ),
            blots,
        });

        if (!painting) {
            close();

            return;
        }

        const frames = findSheets()
            .filter((sheet) => sheet !== canvas)
            .map((sheet) =>
                sheet.closest('.landing-sky')
                    ? createSky(sheet, theme)
                    : createFrame(sheet, banner, theme, blots),
            )
            .filter((sheet) => sheet !== null);
        prepareRows();
        prepareColors(theme);
        play([painting, ...frames]);
    });

    return () => {
        isCancelled = true;
        endEntrance();
    };
}
