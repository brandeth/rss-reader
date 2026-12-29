import { landingUrl, themes } from '@/components/landing-picture';
import { useMovingScenery } from '@/hooks/use-moving-scenery';
import { cn } from '@/lib/utils';

const size = { width: 1536, height: 1024 };
const imageClass = 'absolute inset-0 size-full max-w-none object-cover';

/**
 * The lighthouse at the top of the landing page. The sun and the moon are not in the paintings, so that they can set and rise behind the hills when the theme changes. High contrast leaves it out.
 */
export function LandingHero({ className }: { className?: string }) {
    const canMove = useMovingScenery('(prefers-reduced-motion: no-preference)');
    const sky = { maskImage: `url(${landingUrl('sky.webp')})` };

    return (
        <div
            aria-hidden="true"
            className={cn(
                'landing-hero day-and-night pointer-events-none select-none in-data-[contrast=high]:hidden forced-colors:hidden',
                className,
            )}
        >
            {/* The styles choose the theme, because the server does not know it. The browser only loads the one it shows. */}
            {themes.map(({ theme, folder }) => (
                <div key={theme} data-theme={theme}>
                    <img
                        loading="lazy"
                        src={landingUrl(`${folder}/hero.webp`)}
                        srcSet={`${landingUrl(`${folder}/hero-small.webp`)} 960w, ${landingUrl(`${folder}/hero.webp`)} 1536w`}
                        sizes="(min-width: 48rem) 100vw, 165vw"
                        {...size}
                        alt=""
                        fetchPriority="high"
                        className={imageClass}
                    />
                </div>
            ))}
            <div className="dusk" />
            <div className="sky mix-blend-screen" style={sky}>
                <div className="moonlight" />
            </div>
            <div className="sky" style={sky}>
                <img
                    src={landingUrl('day/sun.webp')}
                    width={360}
                    height={360}
                    alt=""
                    className="sun"
                />
                <img
                    src={landingUrl('night/moon.webp')}
                    width={208}
                    height={208}
                    alt=""
                    className="moon"
                />
            </div>
            {themes.map(({ theme, folder }) => (
                <div key={theme} data-theme={theme} className="details">
                    <img
                        loading="lazy"
                        src={landingUrl(
                            `${folder}/hero-${canMove ? 'motion' : 'still'}.svg`,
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
