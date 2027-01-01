import { useRef } from 'react';
import { landingUrl, themes } from '@/components/landing-picture';
import { useBreeze } from '@/hooks/use-breeze';
import { useMovingScenery } from '@/hooks/use-moving-scenery';
import { cn } from '@/lib/utils';

const size = { width: 1254, height: 1254 };
const imageClass = 'absolute inset-0 size-full max-w-none object-cover';

/** A painting of a desk at the window, where a breeze moves the curtain. High contrast leaves it out. */
export function LandingNook({
    sizes,
    className,
}: {
    sizes: string;
    className?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const canMove = useMovingScenery('(prefers-reduced-motion: no-preference)');
    useBreeze(ref, canMove);

    return (
        <div
            ref={ref}
            aria-hidden="true"
            className={cn(
                'day-and-night pointer-events-none isolate select-none [view-transition-name:landing-nook] in-data-[contrast=high]:hidden forced-colors:hidden',
                className,
            )}
        >
            {/* The styles choose the theme, because the server does not know it. The browser only loads the one it shows. */}
            {themes.map(({ theme, folder }) => (
                <div key={theme} data-theme={theme}>
                    <img
                        loading="lazy"
                        src={landingUrl(`${folder}/nook.webp`)}
                        srcSet={`${landingUrl(`${folder}/nook-small.webp`)} 720w, ${landingUrl(`${folder}/nook.webp`)} ${size.width}w`}
                        sizes={sizes}
                        {...size}
                        alt=""
                        className={imageClass}
                    />
                    {/* It covers the curtain of the painting with a moving one, from the back to the front. */}
                    {canMove && (
                        <canvas {...size} className={imageClass}>
                            {['wall', 'curtain', 'plant'].map((layer) => (
                                <img
                                    key={layer}
                                    loading="lazy"
                                    src={landingUrl(
                                        `${folder}/nook-${layer}.webp`,
                                    )}
                                    alt=""
                                />
                            ))}
                        </canvas>
                    )}
                </div>
            ))}
            {themes.map(({ theme, folder }) => (
                <div key={theme} data-theme={theme} className="details">
                    <img
                        loading="lazy"
                        src={landingUrl(
                            `${folder}/nook-${canMove ? 'motion' : 'still'}.svg`,
                        )}
                        {...size}
                        alt=""
                        className={imageClass}
                    />
                </div>
            ))}
        </div>
    );
}
