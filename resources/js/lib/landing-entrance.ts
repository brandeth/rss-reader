import type { ResolvedAppearance } from '@/hooks/use-appearance';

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

type Line = {
    color: string;
    width: number;
    opacity: number;
    start: number;
    duration: number;
    points: { x: number; y: number; distance: number }[];
    /** How far it is drawn already. */
    drawn: number;
};

const size = { width: 1536, height: 1024 };
/** Sharp enough for soft lines, and much faster than all pixels of a sharp screen. */
const widestCanvas = 1600;
const fade = { start: 2150, duration: 600 };

const pencils = {
    light: ['#398088', '#155550', '#287566', '#a55b24', '#bd722b'],
    dark: ['#86aebb', '#c4dcd4', '#8fbdb3', '#c99f72', '#d9b384'],
};

const waiting = new Set<() => void>();
let finish: (() => void) | null = null;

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

/** Show the painting soon, such as when the theme is about to change. */
export function endEntrance(): void {
    finish?.();
}

function close(canvas: HTMLCanvasElement): void {
    delete document.documentElement.dataset.entrance;
    // This frees its memory.
    canvas.width = 0;
    canvas.height = 0;

    const runs = [...waiting];
    waiting.clear();
    runs.forEach((run) => run());
}

function readLine(
    [color, width, opacity, start, duration, values]: SketchLine,
    theme: ResolvedAppearance,
): Line {
    const points: Line['points'] = [];
    let x = 0;
    let y = 0;
    let distance = 0;

    for (let index = 0; index < values.length; index += 2) {
        x += values[index] / 2;
        y += values[index + 1] / 2;
        distance +=
            index > 0 ? Math.hypot(values[index], values[index + 1]) / 2 : 0;
        points.push({ x, y, distance });
    }

    return {
        color: pencils[theme][color],
        width,
        opacity,
        start,
        duration,
        points,
        drawn: 0,
    };
}

/** Only add what is new since the last frame. */
function drawLine(
    context: CanvasRenderingContext2D,
    line: Line,
    time: number,
): void {
    const { points, drawn } = line;
    const length = points[points.length - 1].distance;
    const reached =
        length * Math.min(1, Math.max(0, time - line.start) / line.duration);

    if (reached <= drawn) {
        return;
    }

    context.strokeStyle = line.color;
    context.globalAlpha = line.opacity;
    context.lineWidth = line.width;
    context.beginPath();

    for (let index = 1; index < points.length; index++) {
        const from = points[index - 1];
        const to = points[index];

        if (to.distance <= drawn || to.distance === from.distance) {
            continue;
        }

        const place = (distance: number) => {
            const part =
                (distance - from.distance) / (to.distance - from.distance);

            return [
                from.x + (to.x - from.x) * part,
                from.y + (to.y - from.y) * part,
            ] as const;
        };

        if (from.distance <= drawn) {
            context.moveTo(...place(drawn));
        }

        if (to.distance >= reached) {
            context.lineTo(...place(reached));
            break;
        }

        context.lineTo(to.x, to.y);
    }

    context.stroke();
    line.drawn = reached;
}

/** A blot with a soft edge, as a small picture, because that is fast to draw at any size. */
function drawBlot(outline: number[]): HTMLCanvasElement {
    const blot = document.createElement('canvas');
    blot.width = 256;
    blot.height = 256;
    const context = blot.getContext('2d')!;
    context.translate(128, 128);
    context.globalAlpha = 0.16;

    for (let scale = 1.12; scale > 0.7; scale -= 0.035) {
        context.beginPath();

        for (let index = 0; index < outline.length; index += 2) {
            context.lineTo(outline[index] * scale, outline[index + 1] * scale);
        }

        context.fill();
    }

    return blot;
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
 * Draw the painting with a pencil and let the color flow in. The canvas is a sheet of paper over the painting: the lines are drawn on it, and the color is the painting below, where the paper is washed away.
 */
function play(
    canvas: HTMLCanvasElement,
    sketch: Sketch,
    theme: ResolvedAppearance,
): void {
    const context = canvas.getContext('2d');

    if (!context) {
        close(canvas);

        return;
    }

    const width = Math.min(
        widestCanvas,
        Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio)),
    );
    canvas.width = width;
    canvas.height = Math.round((width / size.width) * size.height);
    const style = getComputedStyle(canvas);
    const paper = context.createLinearGradient(0, 0, 0, canvas.height / 2);
    paper.addColorStop(0, style.getPropertyValue('--paper-top').trim());
    paper.addColorStop(1, style.getPropertyValue('--paper').trim());
    context.fillStyle = paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.scale(width / size.width, width / size.width);
    context.lineJoin = 'round';
    document.documentElement.dataset.entrance = 'play';

    const blots = sketch.blots.map(drawBlot);
    let lines = [...sketch.lines, ...(theme === 'light' ? sketch.sun : [])].map(
        (line) => readLine(line, theme),
    );
    let washes = sketch.washes;
    let start = 0;
    let last = 0;
    let slow = 0;
    let isFading = false;
    let isOver = false;

    const leave = (duration: number) => {
        if (!isFading) {
            isFading = true;
            const over = () => {
                isOver = true;
                finish = null;
                close(canvas);
            };
            canvas
                .animate(
                    { opacity: [1, 0] },
                    { duration, easing: 'ease-in-out', fill: 'forwards' },
                )
                .finished.then((animation) => {
                    over();
                    animation.cancel();
                }, over);
        }
    };
    finish = () => leave(200);

    const draw = (now: number) => {
        if (isOver) {
            return;
        }

        start ||= now;
        const time = now - start;
        // A device that cannot keep up gets the painting instead.
        slow = last && now - last > 30 ? slow + 1 : Math.max(0, slow - 0.5);
        last = now;

        context.globalCompositeOperation = 'source-over';
        lines = lines.filter((line) => {
            if (line.start < time) {
                drawLine(context, line, time);
            }

            return time < line.start + line.duration;
        });

        context.globalCompositeOperation = 'destination-out';
        context.globalAlpha = 1;
        washes = washes.filter(([blot, x, y, scaleX, scaleY, from, length]) => {
            const progress = Math.min(1, Math.max(0, time - from) / length);

            if (progress > 0) {
                const reach = 128 * (1 - (1 - progress) ** 2);
                context.drawImage(
                    blots[blot],
                    x - reach * scaleX,
                    y - reach * scaleY,
                    2 * reach * scaleX,
                    2 * reach * scaleY,
                );
            }

            return progress < 1;
        });

        if (slow > 8) {
            leave(300);
        } else if (time > fade.start) {
            leave(fade.duration);
        }

        requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
}

/** Start the entrance once the painting is there. The page decides before it shows anything whether there is one. */
export function startEntrance(
    canvas: HTMLCanvasElement,
    sketchUrl: string,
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
        fetch(sketchUrl).then((response) => response.json() as Promise<Sketch>),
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
        if (loaded && height > 0 && bottom > 0) {
            play(canvas, loaded[0], theme);
        } else {
            close(canvas);
        }
    });

    return () => {
        isCancelled = true;
        finish?.();
    };
}
