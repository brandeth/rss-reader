import { useRef } from 'react';
import { landingUrl, themes } from '@/components/landing-picture';
import { useIsVisible } from '@/hooks/use-is-visible';
import { useMovingScenery } from '@/hooks/use-moving-scenery';

/** Next to the text on most phones. The first two numbers are percentages of the width and distances from the top in rem. */
const stars = [
    [35, 1.2, 0.7],
    [64, 1, 0.6],
    [11, 5.1, 0.8],
    [47, 4.9, 0.6],
    [93, 5.6, 0.7],
    [72, 9.4, 0.7],
    [95, 9.8, 1],
    [84, 11.7, 0.7],
    [91, 13.7, 0.6],
    [77, 16.2, 0.9],
    [94, 17.8, 0.7],
    [33, 19.3, 0.6],
    [66, 19.2, 0.8],
    [59, 24.3, 0.7],
    [95, 24, 0.8],
];

const birds = [
    { left: '79%', top: '10.1rem', width: 18, animationDelay: '-0.6s' },
    { left: '89%', top: '11.4rem', width: 13, animationDelay: '-2.2s' },
];

/** The left one and the right one, which meet in the body. */
const wings = [
    'M-26-6q16-4 26 5Q2.5 2 1.5 4.4 0 6-2 5-10-5-26-6Z',
    'M0-1Q10-14 29-9 11-10 1 5-1 6-2.4 4-2.5 1 0-1Z',
];

/** They have the shape of a cloud in the painting. Their color comes up from there, at a time in milliseconds of the entrance. */
const clouds = [
    { left: '52%', top: '23.6rem', width: '38%', opacity: 0.8, color: 1500 },
    { left: '76%', top: '14.1rem', width: '34%', opacity: 0.7, color: 1750 },
    { left: '66%', top: '6.5rem', width: '42%', opacity: 1, color: 1950 },
    { left: '-14%', top: '4.4rem', width: '36%', opacity: 0.55, color: 2000 },
];

/**
 * The sky behind the text on phones, where the painting of the lighthouse starts below it. It goes on behind the painting, which fades into it. High contrast leaves it out.
 */
export function LandingSky() {
    const ref = useRef<HTMLDivElement>(null);
    const canMove = useMovingScenery(
        '(prefers-reduced-motion: no-preference) and (width < 48rem)',
    );
    const isVisible = useIsVisible(ref);
    const cloud = { maskImage: `url(${landingUrl('cloud.webp')})` };

    return (
        <div
            ref={ref}
            aria-hidden="true"
            className="landing-sky day-and-night pointer-events-none absolute inset-x-0 -top-(--head) -bottom-32 select-none in-data-[contrast=high]:hidden md:hidden forced-colors:hidden"
        >
            {themes.map(({ theme }) => (
                <div key={theme} data-theme={theme}>
                    {theme === 'dark' && (
                        <div data-color={1900} className="glow" />
                    )}
                    {clouds.map(({ opacity, color, ...place }) => (
                        <div
                            key={place.top}
                            data-pencil="cloud"
                            data-color={color}
                            className="cloud"
                            style={{ ...cloud, ...place, opacity }}
                        />
                    ))}
                    {theme === 'dark' ? (
                        <svg
                            data-color={1700}
                            className="absolute size-full"
                            fill="#dfe9ea"
                        >
                            {stars.map(([x, y, size]) => (
                                <circle
                                    key={`${x}-${y}`}
                                    data-pencil="star"
                                    cx={`${x}%`}
                                    cy={`${y}rem`}
                                    r={size}
                                    opacity={size * 0.8}
                                />
                            ))}
                        </svg>
                    ) : (
                        <div
                            data-color={1850}
                            data-paused={canMove && isVisible ? undefined : ''}
                            className="landing-layers absolute inset-0"
                        >
                            <div className="flock inset-0">
                                {birds.map(({ animationDelay, ...place }) => (
                                    <div
                                        key={place.left}
                                        data-pencil="bird"
                                        className="gull aspect-57/20 -rotate-12"
                                        style={{ ...place, animationDelay }}
                                    >
                                        {wings.map((wing) => (
                                            <svg
                                                key={wing}
                                                viewBox="-27 -14 57 20"
                                                fill="#124848"
                                                style={{ animationDelay }}
                                            >
                                                <path d={wing} />
                                            </svg>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ))}
            <div className="dusk" />
            <canvas className="entrance" />
        </div>
    );
}
