import type { ResolvedAppearance } from '@/hooks/use-appearance';

/** How long the moving parts take to come to rest, before the sun sets or rises. */
export const settleTime = 200;

/** Together with the time to come to rest, the change takes 1.8 seconds. */
const changeTime = 1600;

/** Far enough down to be behind the hills. */
const sunBelowHills = '0 224%';
const moonBelowHills = '0 153%';

/**
 * From day to night. From night to day is the same, backwards.
 */
export const partKeyframes = {
    glow: [
        { opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.35 },
        { opacity: 0, offset: 0.77 },
        { opacity: 0, offset: 1 },
    ],
    sun: [
        {
            translate: '0 0',
            scale: 1,
            offset: 0,
            easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)',
        },
        { translate: sunBelowHills, scale: 1.18, offset: 0.52 },
        { translate: sunBelowHills, scale: 1.18, offset: 1 },
    ],
    gulls: [
        {
            translate: '0 0',
            opacity: 1,
            offset: 0,
            easing: 'cubic-bezier(0.42, 0, 1, 1)',
        },
        { translate: '-90% -70%', opacity: 0, offset: 0.42 },
        { translate: '-90% -70%', opacity: 0, offset: 1 },
    ],
    dayClouds: fade(1, 0, 0.35, 0.73),
    nightClouds: fade(0, 1, 0.27, 0.73),
    dayShore: fade(1, 1, 0, 1),
    nightShore: fade(0, 1, 0.25, 0.77),
    moon: [
        { translate: moonBelowHills, offset: 0 },
        {
            translate: moonBelowHills,
            offset: 0.44,
            easing: 'cubic-bezier(0.15, 0.6, 0.3, 1)',
        },
        { translate: '0 0', offset: 0.94 },
        { translate: '0 0', offset: 1 },
    ],
    stars: fade(0, 1, 0.58, 0.88),
    lamp: [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.67 },
        { opacity: 0.8, offset: 0.72 },
        { opacity: 0.25, offset: 0.76 },
        { opacity: 1, offset: 0.88 },
        { opacity: 1, offset: 1 },
    ],
    beam: fade(0, 1, 0.77, 0.96),
} satisfies Record<string, Keyframe[]>;

function fade(from: number, to: number, start: number, end: number) {
    return [
        { opacity: from, offset: 0 },
        { opacity: from, offset: start, easing: 'ease-in-out' },
        { opacity: to, offset: end },
        { opacity: to, offset: 1 },
    ].filter(
        ({ offset }, index, all) =>
            index === 0 || offset !== all[index - 1].offset,
    );
}

/** The colors on the way from day to night. The text stays darker or lighter than the sky behind it. */
const colorsBetween: Record<string, [color: string, offset: number][]> = {
    '--background': [
        ['#ffdcb0', 0.24],
        ['#c9776a', 0.41],
        ['#3b2f55', 0.58],
    ],
    '--foreground': [
        ['#5b2a3c', 0.39],
        ['#f4eed9', 0.46],
    ],
    '--signal': [
        ['#8f2410', 0.38],
        ['#ffb08a', 0.47],
    ],
};

/** The colors of the page that change along with the sky. Each one is registered as a color in app.css. */
const colorNames = [
    '--background',
    '--foreground',
    '--card',
    '--card-foreground',
    '--primary',
    '--primary-foreground',
    '--primary-hover',
    '--secondary',
    '--secondary-foreground',
    '--muted',
    '--muted-foreground',
    '--accent',
    '--accent-foreground',
    '--ring',
    '--border',
    '--sidebar',
    '--sidebar-foreground',
    '--selected',
    '--selected-foreground',
    '--signal',
    '--unread',
];

export function readColors(): string[] {
    const style = getComputedStyle(document.documentElement);

    return colorNames.map((name) => style.getPropertyValue(name));
}

function colorKeyframes(day: string[], night: string[]): Keyframe[][] {
    return colorNames.map((name, index) => {
        const between = colorsBetween[name];

        return between
            ? [
                  { [name]: day[index], offset: 0 },
                  ...between.map(([color, offset]) => ({
                      [name]: color,
                      offset,
                  })),
                  { [name]: night[index], offset: 0.85 },
                  { [name]: night[index], offset: 1 },
              ]
            : [
                  { [name]: day[index], offset: 0 },
                  { [name]: day[index], offset: 0.36 },
                  { [name]: night[index], offset: 0.54 },
                  { [name]: night[index], offset: 1 },
              ];
    });
}

/** The same movement in the other direction, so that speeding up becomes slowing down. */
export function reverseKeyframes(keyframes: Keyframe[]): Keyframe[] {
    return keyframes
        .map((keyframe, index) => {
            const { easing = 'linear' } = keyframes[index - 1] ?? {};

            return {
                ...keyframe,
                offset: 1 - (keyframe.offset ?? 0),
                easing: reverseEasing(easing),
            };
        })
        .reverse();
}

function reverseEasing(easing: string): string {
    const points = easing.match(/^cubic-bezier\((.+)\)$/)?.[1].split(',');

    if (!points) {
        // The other ones in use, linear and ease-in-out, are the same both ways.
        return easing;
    }

    const [x1, y1, x2, y2] = points.map(Number);

    return `cubic-bezier(${[1 - x2, 1 - y2, 1 - x1, 1 - y1].join(', ')})`;
}

export type SceneTimeline = {
    /** Go to the day or the night from wherever the scene is now. */
    goTo: (theme: ResolvedAppearance) => void;
    cancel: () => void;
};

/**
 * Prepare the change in its first frame. It does not move until goTo is called.
 */
export function createTimeline(
    parts: HTMLElement[],
    colors: Record<ResolvedAppearance, string[]>,
    startsAt: ResolvedAppearance,
    onFinish: () => void,
): SceneTimeline {
    const root = document.documentElement;
    const movements: [HTMLElement, Keyframe[]][] = [
        ...colorKeyframes(colors.light, colors.dark).map(
            (keyframes): [HTMLElement, Keyframe[]] => [root, keyframes],
        ),
        ...parts.map((part): [HTMLElement, Keyframe[]] => [
            part,
            partKeyframes[part.dataset.part as keyof typeof partKeyframes],
        ]),
    ];

    // Browsers show wrong frames when these play backwards, so each direction has its own keyframes.
    const prepare = (to: ResolvedAppearance, startTime: number) => {
        const animations = movements.map(([element, keyframes]) => {
            const animation = element.animate(
                to === 'dark' ? keyframes : reverseKeyframes(keyframes),
                { duration: changeTime, fill: 'both' },
            );
            animation.pause();
            animation.currentTime = startTime;

            return animation;
        });
        animations[0].onfinish = onFinish;

        return animations;
    };

    // The colors already move, so buttons must not follow them with a transition of their own.
    root.dataset.sceneChanging = '';

    let direction: ResolvedAppearance = startsAt === 'light' ? 'dark' : 'light';
    let animations = prepare(direction, 0);
    const cancel = () => animations.forEach((animation) => animation.cancel());

    return {
        goTo: (theme) => {
            if (theme !== direction) {
                const elapsed = Number(animations[0].currentTime);
                const turned = prepare(theme, changeTime - elapsed);
                cancel();
                animations = turned;
                direction = theme;
            }

            // Playing a finished animation would start it again.
            animations
                .filter(({ playState }) => playState !== 'finished')
                .forEach((animation) => animation.play());
        },
        cancel: () => {
            cancel();
            delete root.dataset.sceneChanging;
        },
    };
}

/** Let images that came to rest move again, from where they are now. */
export function resume(images: Iterable<HTMLElement>): void {
    for (const animation of [...images].flatMap((image) =>
        image.getAnimations(),
    )) {
        if (animation instanceof CSSAnimation) {
            animation.currentTime = 0;
        } else {
            animation.cancel();
        }
    }
}

/** Bring moving images back to where they are in the still picture. */
export function settle(images: Iterable<HTMLElement>): Promise<unknown> {
    return Promise.all(
        [...images].flatMap((image) => {
            if (image.getAnimations().length === 0) {
                return [];
            }

            const { translate, rotate, opacity } = getComputedStyle(image);

            return image.animate(
                [
                    { translate, rotate, opacity },
                    {
                        translate: '0px 0px',
                        rotate: '0deg',
                        opacity: image.style.opacity || '1',
                    },
                ],
                { duration: settleTime, easing: 'ease-out', fill: 'forwards' },
            ).finished;
        }),
    );
}
