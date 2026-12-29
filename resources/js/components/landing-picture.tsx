import { useMovingScenery } from '@/hooks/use-moving-scenery';
import { cn } from '@/lib/utils';

const files = import.meta.glob<string>('../../images/landing/**/*', {
    eager: true,
    import: 'default',
    query: '?url',
});

const themes = [
    { theme: 'light', folder: 'day', className: 'dark:hidden' },
    { theme: 'dark', folder: 'night', className: 'hidden dark:block' },
] as const;

const scenes = {
    hero: { width: 1536, height: 1024, small: 960 },
    nook: { width: 1254, height: 1254, small: 720 },
    sunset: { width: 2172, height: 724, small: 1200 },
};

function url(file: string): string {
    return files[`../../images/landing/${file}`];
}

/**
 * A painting by day in the light theme and by night in the dark one, with a few parts that move. High contrast leaves it out.
 */
export function LandingScene({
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
    const canMove = useMovingScenery('(prefers-reduced-motion: no-preference)');
    const { width, height, small } = scenes[name];
    const imageClass = 'absolute inset-0 size-full max-w-none object-cover';

    return (
        <div
            aria-hidden="true"
            className={cn(
                'pointer-events-none select-none in-data-[contrast=high]:hidden forced-colors:hidden',
                className,
            )}
        >
            {/* Both are on the page and the styles show one of them, because the server does not know the theme. The browser only loads the one it shows. */}
            {themes.map(({ theme, folder, className: themeClass }) => (
                <div key={theme} data-theme={theme} className={themeClass}>
                    <img
                        loading="lazy"
                        src={url(`${folder}/${name}.webp`)}
                        srcSet={`${url(`${folder}/${name}-small.webp`)} ${small}w, ${url(`${folder}/${name}.webp`)} ${width}w`}
                        sizes={sizes}
                        width={width}
                        height={height}
                        alt=""
                        fetchPriority={isFirst ? 'high' : undefined}
                        className={imageClass}
                    />
                    <img
                        loading="lazy"
                        src={url(
                            `${folder}/${name}-${canMove ? 'motion' : 'still'}.svg`,
                        )}
                        width={width}
                        height={height}
                        alt=""
                        className={imageClass}
                    />
                </div>
            ))}
        </div>
    );
}

/** A small painting with a version for each theme. */
export function LandingPicture({
    name,
    width,
    height,
    className,
}: {
    name: string;
    width: number;
    height: number;
    className?: string;
}) {
    return (
        <div className="pointer-events-none select-none">
            {themes.map(({ theme, folder, className: themeClass }) => (
                <div key={theme} data-theme={theme} className={themeClass}>
                    <img
                        loading="lazy"
                        src={url(`${folder}/${name}.webp`)}
                        width={width}
                        height={height}
                        alt=""
                        className={className}
                    />
                </div>
            ))}
        </div>
    );
}

/** A tiny square picture that looks the same in both themes, like the icon of a site. */
export function LandingThumbnail({ name }: { name: string }) {
    return (
        <img
            loading="lazy"
            src={url(`${name}-thumb.webp`)}
            width={144}
            height={144}
            alt=""
            className="size-4 shrink-0 rounded-sm"
        />
    );
}
