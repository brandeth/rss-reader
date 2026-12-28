import { Pause, Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import dayScene from '../../images/hero/day/scene.svg';
import nightScene from '../../images/hero/night/scene.svg';

const images = import.meta.glob<string>('../../images/hero/**/*.svg', {
    eager: true,
    import: 'default',
});

const sceneWidth = 1190;
const sceneHeight = 620;

type Box = [x: number, y: number, width: number, height: number];

const everything: Box = [0, 0, sceneWidth, sceneHeight];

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
            left: `${(x / sceneWidth) * 100}%`,
            top: `${(y / sceneHeight) * 100}%`,
            width: `${(width / sceneWidth) * 100}%`,
            height: `${(height / sceneHeight) * 100}%`,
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
        layer(`${folder}/cloud-east`, [484, 32, 295, 84], drift(14, '-9%')),
        layer(`${folder}/cloud-west`, [22, 114, 293, 87], drift(17, '7%')),
        layer(`${folder}/cloud-low`, [22, 177, 423, 86], drift(20, '5%')),
    ];
}

function bay(folder: 'day' | 'night') {
    return [
        layer(`${folder}/water`, everything),
        layer(`${folder}/ripples-far`, [159, 419, 522, 83], drift(5, '1.2%')),
        layer(`${folder}/ripples-mid`, [160, 469, 891, 88], drift(6, '-1%')),
        layer(`${folder}/ripples-near`, [152, 520, 843, 87], drift(7, '1.2%')),
        layer(`${folder}/glints`, everything, drift(5, '0.3%')),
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
        layer(`${folder}/land`, everything),
    ];
}

function fade(name: string, seconds: number, delay = 0): CSSProperties {
    return { animation: `${name} ${seconds}s ease-in-out ${delay}s infinite` };
}

const signals = [
    layer('signal-1', [871, 31, 53, 69], fade('scene-signal', 4)),
    layer('signal-2', [885, 15, 63, 94], fade('scene-signal', 4, 0.4)),
    layer('signal-3', [902, 0, 72, 116], fade('scene-signal', 4, 0.8)),
];

const sky: Box = [0, 0, sceneWidth, 310];

/** The layers of each scene go from back to front. */
const scenes = {
    light: {
        still: dayScene,
        layers: [
            layer('day/sun', [215, 34, 134, 134]),
            ...clouds('day'),
            layer(
                'day/gull-1',
                [361, 63, 167, 121],
                drift(6, '16%', '-10%', '-5deg'),
            ),
            layer(
                'day/gull-2',
                [465, 94, 151, 114],
                drift(7, '-14%', '9%', '4deg'),
            ),
            layer(
                'day/gull-3',
                [411, 154, 138, 109],
                drift(5, '12%', '8%', '5deg'),
            ),
            ...bay('day'),
            layer('day/halo', [752, 3, 166, 166], {
                opacity: 0,
                ...fade('scene-glow', 4),
            }),
            ...signals,
        ],
    },
    dark: {
        still: nightScene,
        layers: [
            layer('night/stars', sky),
            layer('night/stars-slow', sky, fade('scene-signal', 7)),
            layer('night/stars-fast', sky, fade('scene-signal', 5, 1.5)),
            layer('night/moon', [184, 3, 196, 196]),
            ...clouds('night'),
            layer('night/beam', [380, 60, 470, 220], fade('scene-dim', 6)),
            ...bay('night'),
            layer('night/lamp', [752, 3, 166, 166], fade('scene-dim', 6)),
            ...signals,
        ],
    },
};

const canMoveQuery =
    '(min-width: 64rem) and (prefers-reduced-motion: no-preference)';

function subscribe(listener: () => void) {
    const query = window.matchMedia(canMoveQuery);
    query.addEventListener('change', listener);

    return () => query.removeEventListener('change', listener);
}

function load(src: string): Promise<void> {
    const image = new Image();
    image.src = src;

    return image.decode();
}

/**
 * A lighthouse by the sea, by day in the light theme and by night in the dark one. It only moves on large screens, and never when the device asks for reduced motion.
 */
export function HeroScene({ className }: { className?: string }) {
    const { resolvedAppearance: theme } = useAppearance();
    const { still, layers } = scenes[theme];
    const [loadedTheme, setLoadedTheme] = useState<ResolvedAppearance>();
    const [isPaused, setIsPaused] = useState(false);
    const canMove = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(canMoveQuery).matches,
        () => false,
    );
    const isLayered = canMove && loadedTheme === theme;
    const Icon = isPaused ? Play : Pause;

    useEffect(() => {
        let isCurrent = true;

        if (canMove) {
            // Without all of its parts, the scene stays a still picture.
            void Promise.all(
                scenes[theme].layers.map(({ src }) => load(src)),
            ).then(
                () => isCurrent && setLoadedTheme(theme),
                () => {},
            );
        }

        return () => {
            isCurrent = false;
        };
    }, [canMove, theme]);

    return (
        <div className={cn('relative', className)}>
            <img
                src={still}
                alt=""
                width={sceneWidth}
                height={sceneHeight}
                fetchPriority="high"
                className={cn('h-auto w-full', isLayered && 'invisible')}
            />
            {isLayered &&
                layers.map(({ name, src, style }) => (
                    <img
                        key={name}
                        src={src}
                        alt=""
                        className={cn(
                            'absolute max-w-none',
                            isPaused && '[animation-play-state:paused]!',
                        )}
                        style={style}
                    />
                ))}
            {isLayered && (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsPaused(!isPaused)}
                    className="absolute right-4 -bottom-6"
                >
                    <Icon aria-hidden="true" />
                    {isPaused ? 'Play animation' : 'Pause animation'}
                </Button>
            )}
        </div>
    );
}
