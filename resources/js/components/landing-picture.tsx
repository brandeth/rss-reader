const files = import.meta.glob<string>('../../images/landing/**/*', {
    eager: true,
    import: 'default',
    query: '?url',
});

export const themes = [
    { theme: 'light', folder: 'day', className: 'dark:hidden' },
    { theme: 'dark', folder: 'night', className: 'hidden dark:block' },
] as const;

export function landingUrl(file: string): string {
    return files[`../../images/landing/${file}`];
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
                        src={landingUrl(`${folder}/${name}.webp`)}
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
            src={landingUrl(`${name}-thumb.webp`)}
            width={144}
            height={144}
            alt=""
            className="size-4 shrink-0 rounded-sm"
        />
    );
}
