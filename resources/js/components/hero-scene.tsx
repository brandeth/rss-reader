import { Pause, Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import scene from '../../images/hero/scene.svg';

const images = import.meta.glob<string>('../../images/hero/*.svg', {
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

function signal(delay: number) {
    return { animation: `scene-signal 4s ease-in-out ${delay}s infinite` };
}

/** From back to front. */
const layers = [
    layer('sun', [215, 34, 134, 134]),
    layer('cloud-east', [484, 32, 295, 84], drift(14, '-9%')),
    layer('cloud-west', [22, 114, 293, 87], drift(17, '7%')),
    layer('cloud-low', [22, 177, 423, 86], drift(20, '5%')),
    layer('gull-1', [361, 63, 167, 121], drift(6, '16%', '-10%', '-5deg')),
    layer('gull-2', [465, 94, 151, 114], drift(7, '-14%', '9%', '4deg')),
    layer('gull-3', [411, 154, 138, 109], drift(5, '12%', '8%', '5deg')),
    layer('water', everything),
    layer('ripples-far', [159, 419, 522, 83], drift(5, '1.2%')),
    layer('ripples-mid', [160, 469, 891, 88], drift(6, '-1%')),
    layer('ripples-near', [152, 520, 843, 87], drift(7, '1.2%')),
    layer('glints', everything, drift(5, '0.3%')),
    layer('boat-reflection', [117, 426, 183, 70], drift(8, '4%')),
    layer('sailboat', [161, 346, 111, 133], {
        ...drift(8, '6%', '-1%', '2.5deg'),
        transformOrigin: '50% 85%',
    }),
    layer('pine-west-small', [618, 210, 188, 185], sway(5, '0.9deg')),
    layer('pine-west', [568, 189, 213, 209], sway(6, '0.8deg')),
    layer('pine-east-small', [1006, 198, 184, 185], sway(5.5, '0.9deg')),
    layer('pine-east', [894, 102, 289, 283], sway(7, '0.7deg')),
    layer('land', everything),
    layer('halo', [752, 3, 166, 166], {
        opacity: 0,
        animation: 'scene-glow 4s ease-in-out infinite',
    }),
    layer('signal-1', [871, 31, 53, 69], signal(0)),
    layer('signal-2', [885, 15, 63, 94], signal(0.4)),
    layer('signal-3', [902, 0, 72, 116], signal(0.8)),
];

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
 * A lighthouse by the sea. It only moves on large screens, and never when the device asks for reduced motion.
 */
export function HeroScene({ className }: { className?: string }) {
    const [isLoaded, setIsLoaded] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const canMove = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(canMoveQuery).matches,
        () => false,
    );
    const isLayered = canMove && isLoaded;
    const Icon = isPaused ? Play : Pause;

    useEffect(() => {
        let isCurrent = true;

        if (canMove) {
            // Without all of its parts, the scene stays a still picture.
            Promise.all(layers.map(({ src }) => load(src))).then(
                () => isCurrent && setIsLoaded(true),
                () => {},
            );
        }

        return () => {
            isCurrent = false;
        };
    }, [canMove]);

    return (
        <div className={cn('relative', className)}>
            {/* The dark trees and birds need a light sky behind them. */}
            <div className="overflow-hidden dark:rounded-xl dark:bg-linear-to-b dark:from-[#cfe6ea] dark:to-[#fdf1dc] dark:p-4">
                <div className="relative">
                    <img
                        src={scene}
                        alt=""
                        width={sceneWidth}
                        height={sceneHeight}
                        fetchPriority="high"
                        className={cn(
                            'h-auto w-full',
                            isLayered && 'invisible',
                        )}
                    />
                    {isLayered &&
                        layers.map(({ name, src, style }) => (
                            <img
                                key={name}
                                src={src}
                                alt=""
                                className={cn(
                                    'absolute max-w-none',
                                    isPaused &&
                                        '[animation-play-state:paused]!',
                                )}
                                style={style}
                            />
                        ))}
                </div>
            </div>
            {isLayered && (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsPaused(!isPaused)}
                    className="absolute right-4 -bottom-6 dark:bottom-4"
                >
                    <Icon aria-hidden="true" />
                    {isPaused ? 'Play animation' : 'Pause animation'}
                </Button>
            )}
        </div>
    );
}
