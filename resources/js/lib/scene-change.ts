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
        { translate: sunBelowHills, scale: 1.18, offset: 0.48 },
        { translate: sunBelowHills, scale: 1.18, offset: 1 },
    ],
    gulls: [
        { translate: '0 0', opacity: 1, offset: 0, easing: 'ease-in' },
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
    beam: fade(0, 1, 0.77, 1),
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
        ['#5b2a3c', 0.36],
        ['#f4eed9', 0.48],
    ],
    '--signal': [
        ['#8f2410', 0.34],
        ['#ffb08a', 0.5],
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
    '--secondary',
    '--secondary-foreground',
    '--muted',
    '--muted-foreground',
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
                  { [name]: day[index], offset: 0.32 },
                  { [name]: night[index], offset: 0.6 },
                  { [name]: night[index], offset: 1 },
              ];
    });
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
    parts: Iterable<HTMLElement>,
    colors: Record<ResolvedAppearance, string[]>,
    startsAt: ResolvedAppearance,
    onFinish: () => void,
): SceneTimeline {
    const timing: KeyframeAnimationOptions = {
        duration: changeTime,
        fill: 'both',
    };
    const animations = [
        ...colorKeyframes(colors.light, colors.dark).map((keyframes) =>
            document.documentElement.animate(keyframes, timing),
        ),
        ...[...parts].map((element) =>
            element.animate(
                partKeyframes[
                    element.dataset.part as keyof typeof partKeyframes
                ],
                timing,
            ),
        ),
    ];

    animations.forEach((animation) => {
        animation.pause();
        animation.currentTime = startsAt === 'light' ? 0 : changeTime;
    });
    animations[0].onfinish = onFinish;

    return {
        goTo: (theme) =>
            animations.forEach((animation) => {
                animation.playbackRate = theme === 'dark' ? 1 : -1;

                // Playing a finished animation would start it again from the other end.
                if (
                    animation.currentTime !==
                    (theme === 'dark' ? changeTime : 0)
                ) {
                    animation.play();
                }
            }),
        cancel: () => animations.forEach((animation) => animation.cancel()),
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
