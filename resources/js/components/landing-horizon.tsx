import { useEffect, useRef } from 'react';
import bannerSketch from '../../images/hero/banner-sketch.json?url';
import { LandingDetails } from '@/components/landing-details';
import { landingUrl, themes } from '@/components/landing-picture';
import { startEntrance } from '@/lib/landing-entrance';
import { cn } from '@/lib/utils';

const scenes = {
    hero: { width: 1536, height: 1024, small: 960 },
    sunset: { width: 2172, height: 724, small: 1200 },
};
const imageClass = 'absolute inset-0 size-full max-w-none object-cover';

/**
 * A painting of the lighthouse and the sea. The sun and the moon are not in it, so that they can set and rise behind the hills when the theme changes. High contrast leaves it out.
 */
export function LandingHorizon({
    name,
    sizes,
    isFirst = false,
    className,
}: {
    name: keyof typeof scenes;
    sizes: string;
    /** Whether people see it as soon as the page opens. */
    isFirst?: boolean;
    className?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const { small, ...size } = scenes[name];
    const loading = isFirst ? undefined : 'lazy';
    const sky = { maskImage: `url(${landingUrl(`${name}-sky.webp`)})` };

    return (
        <div
            ref={ref}
            aria-hidden="true"
            data-scene={name}
            className={cn(
                'landing-horizon day-and-night pointer-events-none select-none in-data-[contrast=high]:hidden forced-colors:hidden',
                className,
            )}
        >
            {/* The styles choose the theme, because the server does not know it. The browser only loads the one it shows. */}
            {themes.map(({ theme, folder }) => (
                <div key={theme} data-theme={theme}>
                    <img
                        loading="lazy"
                        src={landingUrl(`${folder}/${name}.webp`)}
                        srcSet={`${landingUrl(`${folder}/${name}-small.webp`)} ${small}w, ${landingUrl(`${folder}/${name}.webp`)} ${size.width}w`}
                        sizes={sizes}
                        {...size}
                        alt=""
                        fetchPriority={isFirst ? 'high' : undefined}
                        className={imageClass}
                    />
                </div>
            ))}
            <div className="dusk" />
            <div className="sky" style={sky}>
                <div className="moonlight" />
            </div>
            <div className="sky" style={sky}>
                <img
                    loading={loading}
                    src={landingUrl(`day/${name}-sun.webp`)}
                    alt=""
                    className="sun"
                />
                <img
                    loading={loading}
                    src={landingUrl(`night/${name}-moon.webp`)}
                    alt=""
                    className="moon"
                />
            </div>
            <LandingDetails name={name} scene={ref} {...size} />
            {isFirst && <Entrance />}
        </div>
    );
}

/** The paper on which a pencil draws the painting, the first time someone sees it. */
function Entrance() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(
        () =>
            startEntrance(ref.current!, {
                painting: landingUrl('hero-sketch.json'),
                banner: bannerSketch,
            }),
        [],
    );

    return <canvas ref={ref} className="entrance" />;
}
