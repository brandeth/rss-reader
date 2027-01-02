import type { ResolvedAppearance } from '@/hooks/use-appearance';

/** Times are in milliseconds from the start of the drawing. */
export type Line = {
    color: string;
    width: number;
    opacity: number;
    start: number;
    duration: number;
    points: { x: number; y: number; distance: number }[];
    /** How far it is drawn already. */
    drawn: number;
};

/** A place where the paper is washed away, as a blot that grows. */
export type Wash = {
    blot: number;
    x: number;
    y: number;
    /** A blot of size 1 reaches about 100 units from its center. */
    scaleX: number;
    scaleY: number;
    start: number;
    duration: number;
};

export type Place = readonly [x: number, y: number];

/** A canvas with what still has to be drawn on it. */
export type Sheet = {
    canvas: HTMLCanvasElement;
    context: CanvasRenderingContext2D;
    lines: Line[];
    washes: Wash[];
    blots: HTMLCanvasElement[];
};

/** Sharp enough for soft lines, and much faster than all pixels of a sharp screen. */
const widestCanvas = 1600;

/** Two greens, a dark one between them, and two browns. */
export const pencils: Record<ResolvedAppearance, string[]> = {
    light: ['#398088', '#155550', '#287566', '#a55b24', '#bd722b'],
    dark: ['#86aebb', '#c4dcd4', '#8fbdb3', '#c99f72', '#d9b384'],
};

export function createLine(
    places: readonly Place[],
    look: Pick<Line, 'color' | 'width' | 'opacity' | 'start' | 'duration'>,
): Line {
    let distance = 0;

    return {
        ...look,
        points: places.map(([x, y], index) => {
            const [lastX, lastY] = places[Math.max(0, index - 1)];
            distance += Math.hypot(x - lastX, y - lastY);

            return { x, y, distance };
        }),
        drawn: 0,
    };
}

/**
 * Prepare a canvas that is on the page. Lines and washes are in units of which the given number fits in its width.
 */
export function createSheet(
    canvas: HTMLCanvasElement,
    units: number,
    content: Pick<Sheet, 'lines' | 'washes' | 'blots'>,
): Sheet | null {
    const context = canvas.getContext('2d');

    if (!context) {
        return null;
    }

    const { clientWidth, clientHeight } = canvas;
    const width = Math.min(
        widestCanvas,
        Math.round(clientWidth * Math.min(2, window.devicePixelRatio)),
    );
    canvas.width = width;
    canvas.height = Math.round((width / clientWidth) * clientHeight);
    context.scale(width / units, width / units);
    context.lineJoin = 'round';

    return { canvas, context, ...content };
}

/** Cover the sheet with the paper of the styles, which can be a little different at the top. */
export function addPaper({ canvas, context }: Sheet): void {
    const style = getComputedStyle(canvas);
    const paper = context.createLinearGradient(0, 0, 0, canvas.height / 2);
    paper.addColorStop(0, style.getPropertyValue('--paper-top').trim());
    paper.addColorStop(1, style.getPropertyValue('--paper').trim());
    context.save();
    context.resetTransform();
    context.fillStyle = paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.restore();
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
export function drawBlot(outline: number[]): HTMLCanvasElement {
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

/** Draw what is new since the last frame. */
export function drawSheet(sheet: Sheet, time: number): void {
    const { context, blots } = sheet;

    context.globalCompositeOperation = 'source-over';
    sheet.lines = sheet.lines.filter((line) => {
        if (line.start < time) {
            drawLine(context, line, time);
        }

        return time < line.start + line.duration;
    });

    context.globalCompositeOperation = 'destination-out';
    context.globalAlpha = 1;
    sheet.washes = sheet.washes.filter((wash) => {
        const progress = Math.min(
            1,
            Math.max(0, time - wash.start) / wash.duration,
        );

        if (progress > 0) {
            const reach = 128 * (1 - (1 - progress) ** 2);
            context.drawImage(
                blots[wash.blot],
                wash.x - reach * wash.scaleX,
                wash.y - reach * wash.scaleY,
                2 * reach * wash.scaleX,
                2 * reach * wash.scaleY,
            );
        }

        return progress < 1;
    });
}

/** Free the memory of a sheet. */
export function clearSheet(canvas: HTMLCanvasElement): void {
    canvas.width = 0;
    canvas.height = 0;
}
