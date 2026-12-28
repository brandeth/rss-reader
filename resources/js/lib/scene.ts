import type { CSSProperties } from 'react';
import type { ResolvedAppearance } from '@/hooks/use-appearance';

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

/** Bend in the wind. The tips move, while the roots stay almost in place. */
function bend(seconds: number, lean: string, roots: string) {
    return {
        '--bend': lean,
        transformOrigin: `50% ${roots}`,
        animation: `scene-bend ${seconds}s ease-in-out infinite alternate`,
    } as CSSProperties;
}

function fade(name: string, seconds: number, delay = 0): CSSProperties {
    return { animation: `${name} ${seconds}s ease-in-out ${delay}s infinite` };
}

const sky: Box = [0, 0, 1190, 310];

/** The whole scene as one picture, for small screens and until its parts are loaded. */
export const stills = {
    light: {
        wide: images['../../images/hero/day/scene-wide.svg'],
        narrow: images['../../images/hero/day/scene-narrow.svg'],
    },
    dark: {
        wide: images['../../images/hero/night/scene-wide.svg'],
        narrow: images['../../images/hero/night/scene-narrow.svg'],
    },
};

/** The parts of one scene that belong together share their keyframes. */
function group<Part extends string>(
    theme: ResolvedAppearance,
    part: Part,
    layers: ReturnType<typeof layer>[],
) {
    return layers.map((image) => ({ theme, part, ...image }));
}

function clouds(folder: 'day' | 'night') {
    return [
        layer(`${folder}/cloud-west`, [12, 99, 293, 87], drift(17, '7%')),
        layer(`${folder}/cloud-low`, [2, 197, 423, 86], drift(20, '5%')),
    ];
}

function water(folder: 'day' | 'night') {
    return [
        layer(`${folder}/water`, [0, 250, 1190, 370]),
        layer(`${folder}/ripples-far`, [159, 419, 522, 83], drift(5, '1.2%')),
        layer(`${folder}/ripples-mid`, [160, 469, 891, 88], drift(6, '-1%')),
        layer(`${folder}/ripples-near`, [152, 520, 843, 87], drift(7, '1.2%')),
        layer(`${folder}/glints`, [20, 410, 1080, 210], drift(5, '0.3%')),
        layer(`${folder}/boat-reflection`, [117, 426, 183, 70], drift(8, '4%')),
    ];
}

function boatAndPines(folder: 'day' | 'night') {
    return [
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
    ];
}

function land(folder: 'day' | 'night') {
    return [
        layer(`${folder}/land`, [270, 0, 920, 620]),
        // Rows of grass from back to front, each at its own pace. The blades that touch the rocks are part of the land.
        layer(
            `${folder}/grass-1`,
            [747, 327, 394, 34],
            bend(3.1, '-9deg', '75%'),
        ),
        layer(
            `${folder}/grass-2`,
            [667, 350, 477, 29],
            bend(3.7, '-9deg', '71%'),
        ),
        layer(
            `${folder}/grass-3`,
            [613, 362, 532, 33],
            bend(2.8, '-8deg', '72%'),
        ),
        layer(
            `${folder}/grass-4`,
            [552, 377, 610, 37],
            bend(3.4, '-9deg', '76%'),
        ),
        layer(
            `${folder}/grass-5`,
            [543, 399, 586, 30],
            bend(4, '-8deg', '63%'),
        ),
        layer(
            `${folder}/grass-6`,
            [573, 410, 319, 40],
            bend(3, '-8deg', '69%'),
        ),
    ];
}

/**
 * The parts of both scenes, from back to front, named after their keyframes. They leave the sky between the sun and the lighthouse free for text.
 * What is in both scenes has the same place and motion in each, so that one can turn into the other while it moves.
 */
export const parts = [
    ...group('dark', 'stars', [
        layer('night/stars', sky),
        layer('night/stars-slow', sky, fade('scene-twinkle', 7)),
        layer('night/stars-fast', sky, fade('scene-twinkle', 5, 1.5)),
    ]),
    ...group('light', 'sun', [layer('day/sun', [120, 24, 134, 134])]),
    ...group('dark', 'moon', [layer('night/moon', [89, 3, 196, 196])]),
    ...group('light', 'dayClouds', clouds('day')),
    ...group('dark', 'nightClouds', clouds('night')),
    ...group('light', 'gulls', [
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
    ]),
    ...group('dark', 'beam', [
        layer('night/beam', [820, 20, 370, 160], fade('scene-dim', 6)),
    ]),
    ...group('light', 'dayShore', [
        ...water('day'),
        ...boatAndPines('day'),
        ...land('day'),
    ]),
    ...group('dark', 'nightWater', water('night')),
    ...group('dark', 'nightBoatAndPines', boatAndPines('night')),
    ...group('dark', 'nightLand', land('night')),
    ...group('dark', 'lamp', [
        layer('night/lamp', [752, 3, 166, 166], fade('scene-dim', 6)),
    ]),
];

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

/** Resolves when all parts of a scene can be shown right away. */
export function loadParts(theme: ResolvedAppearance) {
    return Promise.all(
        parts
            .filter((part) => part.theme === theme)
            .map(({ src }) => loadImage(src)),
    );
}
