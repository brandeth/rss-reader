import type { CSSProperties } from 'react';

const images = import.meta.glob<string>('../../images/hero/**/*.svg', {
    eager: true,
    import: 'default',
});

type Box = [x: number, y: number, width: number, height: number];

/** The part of the scene that fills the width of the page. The rough edges of the drawing are outside of it. */
export const view = { x: 75, width: 1040, height: 568 };

/**
 * Place one image in the scene. Moving whole images is cheap, because the browser does not have to draw them again.
 */
function layer(
    name: string,
    [x, y, width, height]: Box,
    motion?: CSSProperties,
) {
    return {
        name,
        src: images[`../../images/hero/${name}.svg`],
        style: {
            left: `${((x - view.x) / view.width) * 100}%`,
            top: `${(y / view.height) * 100}%`,
            width: `${(width / view.width) * 100}%`,
            height: `${(height / view.height) * 100}%`,
            ...motion,
        },
    };
}

/** Move to a place and back. Distances are relative to the size of the image. */
function drift(seconds: number, x: string, y = '0%', turn = '0deg') {
    return {
        '--drift-x': x,
        '--drift-y': y,
        '--drift-turn': turn,
        animation: `scene-drift ${seconds}s ease-in-out infinite alternate`,
    } as CSSProperties;
}

function sway(seconds: number, turn: string) {
    return { ...drift(seconds, '0%', '0%', turn), transformOrigin: '50% 95%' };
}

function clouds(folder: 'day' | 'night') {
    return [
        layer(`${folder}/cloud-west`, [12, 99, 293, 87], drift(17, '7%')),
        layer(`${folder}/cloud-low`, [2, 197, 423, 86], drift(20, '5%')),
    ];
}

function bay(folder: 'day' | 'night') {
    return [
        layer(`${folder}/water`, [0, 250, 1190, 370]),
        layer(`${folder}/ripples-far`, [159, 419, 522, 83], drift(5, '1.2%')),
        layer(`${folder}/ripples-mid`, [160, 469, 891, 88], drift(6, '-1%')),
        layer(`${folder}/ripples-near`, [152, 520, 843, 87], drift(7, '1.2%')),
        layer(`${folder}/glints`, [20, 410, 1080, 210], drift(5, '0.3%')),
        layer(`${folder}/boat-reflection`, [117, 426, 183, 70], drift(8, '4%')),
        layer(`${folder}/sailboat`, [161, 346, 111, 133], {
            ...drift(8, '6%', '-1%', '2.5deg'),
            transformOrigin: '50% 85%',
        }),
        layer(
            `${folder}/pine-west-small`,
            [618, 210, 188, 185],
            sway(5, '0.9deg'),
        ),
        layer(`${folder}/pine-west`, [568, 189, 213, 209], sway(6, '0.8deg')),
        layer(
            `${folder}/pine-east-small`,
            [1006, 198, 184, 185],
            sway(5.5, '0.9deg'),
        ),
        layer(`${folder}/pine-east`, [894, 102, 289, 283], sway(7, '0.7deg')),
        layer(`${folder}/land`, [270, 0, 920, 620]),
    ];
}

function fade(name: string, seconds: number, delay = 0): CSSProperties {
    return { animation: `${name} ${seconds}s ease-in-out ${delay}s infinite` };
}

export const signals = [
    layer('signal-1', [871, 31, 53, 69], fade('scene-signal', 4)),
    layer('signal-2', [885, 15, 63, 94], fade('scene-signal', 4, 0.4)),
    layer('signal-3', [902, 0, 72, 116], fade('scene-signal', 4, 0.8)),
];

const sky: Box = [0, 0, 1190, 310];

/** The layers of each scene go from back to front. They leave the sky between the sun and the lighthouse free for text. The signals are in front of both. */
export const scenes = {
    light: {
        wide: images['../../images/hero/day/scene-wide.svg'],
        narrow: images['../../images/hero/day/scene-narrow.svg'],
        layers: [
            layer('day/sun', [120, 24, 134, 134]),
            ...clouds('day'),
            layer(
                'day/gull-2',
                [430, 181, 151, 114],
                drift(7, '-14%', '9%', '4deg'),
            ),
            layer(
                'day/gull-3',
                [376, 208, 138, 109],
                drift(5, '12%', '8%', '5deg'),
            ),
            ...bay('day'),
            layer('day/halo', [752, 3, 166, 166], {
                opacity: 0,
                ...fade('scene-glow', 4),
            }),
        ],
    },
    dark: {
        wide: images['../../images/hero/night/scene-wide.svg'],
        narrow: images['../../images/hero/night/scene-narrow.svg'],
        layers: [
            layer('night/stars', sky),
            layer('night/stars-slow', sky, fade('scene-signal', 7)),
            layer('night/stars-fast', sky, fade('scene-signal', 5, 1.5)),
            layer('night/moon', [89, 3, 196, 196]),
            ...clouds('night'),
            layer('night/beam', [820, 20, 370, 160], fade('scene-dim', 6)),
            ...bay('night'),
            layer('night/lamp', [752, 3, 166, 166], fade('scene-dim', 6)),
        ],
    },
};

/** One picture of the land and the water, which is lighter to show than all of its moving parts. */
function shore(folder: 'day' | 'night') {
    return layer(`${folder}/shore`, [view.x, 0, view.width, view.height]);
}

function still(name: string, box: Box) {
    return layer(name, box);
}

/** What is on screen while day turns into night, from back to front. The parts are named after their keyframes. */
export const changingLayers = [
    { part: 'stars', ...still('night/stars', sky) },
    { part: 'stars', ...still('night/stars-slow', sky) },
    { part: 'stars', ...still('night/stars-fast', sky) },
    { part: 'sun', ...still('day/sun', [120, 24, 134, 134]) },
    { part: 'moon', ...still('night/moon', [89, 3, 196, 196]) },
    { part: 'dayClouds', ...still('day/cloud-west', [12, 99, 293, 87]) },
    { part: 'dayClouds', ...still('day/cloud-low', [2, 197, 423, 86]) },
    { part: 'nightClouds', ...still('night/cloud-west', [12, 99, 293, 87]) },
    { part: 'nightClouds', ...still('night/cloud-low', [2, 197, 423, 86]) },
    { part: 'gulls', ...still('day/gull-2', [430, 181, 151, 114]) },
    { part: 'gulls', ...still('day/gull-3', [376, 208, 138, 109]) },
    { part: 'beam', ...still('night/beam', [820, 20, 370, 160]) },
    { part: 'dayShore', ...shore('day') },
    { part: 'nightShore', ...shore('night') },
    { part: 'lamp', ...still('night/lamp', [752, 3, 166, 166]) },
] as const;

const loads = new Map<string, Promise<HTMLImageElement>>();

/** Resolves when the image can be shown right away. */
export function loadImage(src: string): Promise<HTMLImageElement> {
    const existing = loads.get(src);

    if (existing) {
        return existing;
    }

    const image = new Image();
    image.src = src;
    const loading = image.decode().then(() => image);
    loads.set(src, loading);
    loading.catch(() => loads.delete(src));

    return loading;
}

export function loadImages(layers: readonly { src: string }[]) {
    return Promise.all(layers.map(({ src }) => loadImage(src)));
}
