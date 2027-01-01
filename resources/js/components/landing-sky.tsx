import type { CSSProperties } from 'react';
import { landingUrl, themes } from '@/components/landing-picture';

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
    { left: '79%', top: '10.1rem', width: 18 },
    { left: '89%', top: '11.4rem', width: 13 },
];

/** They have the shape of a cloud in the painting. */
const clouds = [
    { left: '66%', top: '6.5rem', width: '42%', opacity: 1 },
    { left: '76%', top: '14.1rem', width: '34%', opacity: 0.7 },
    { left: '-14%', top: '4.4rem', width: '36%', opacity: 0.55 },
    { left: '52%', top: '23.6rem', width: '38%', opacity: 0.8 },
];

/**
 * The sky behind the text on phones, where the painting of the lighthouse starts below it. It goes on behind the painting, which fades into it. High contrast leaves it out.
 */
export function LandingSky() {
    const cloud = { maskImage: `url(${landingUrl('cloud.webp')})` };

    return (
        <div
            aria-hidden="true"
            className="landing-sky day-and-night pointer-events-none absolute inset-x-0 -top-(--head) -bottom-32 select-none in-data-[contrast=high]:hidden md:hidden forced-colors:hidden"
        >
            {themes.map(({ theme }) => (
                <div key={theme} data-theme={theme}>
                    {clouds.map(({ opacity, ...place }) => (
                        <div
                            key={place.top}
                            className="cloud"
                            style={{ ...cloud, ...place, opacity }}
                        />
                    ))}
                    {theme === 'dark' ? (
                        <svg className="absolute size-full" fill="#dfe9ea">
                            {stars.map(([x, y, size]) => (
                                <circle
                                    key={`${x}-${y}`}
                                    cx={`${x}%`}
                                    cy={`${y}rem`}
                                    r={size}
                                    opacity={size * 0.8}
                                />
                            ))}
                        </svg>
                    ) : (
                        birds.map((bird) => (
                            <svg
                                key={bird.left}
                                viewBox="-27 -14 57 20"
                                fill="#124848"
                                className="absolute -rotate-12"
                                style={bird as CSSProperties}
                            >
                                <path d="M-26-6q16-4 26 5Q10-14 29-9 11-10 1 5L-2 5Q-10-5-26-6Z" />
                            </svg>
                        ))
                    )}
                </div>
            ))}
            <div className="dusk" />
        </div>
    );
}
