import { useState } from 'react';
import { initials } from '@/lib/suggested-feeds';
import { cn } from '@/lib/utils';

/** Text has a contrast of at least 7:1 on each of these, and they are the same in light and dark. */
const colors = [
    'bg-[#fbd9ae] text-[#4a2504]',
    'bg-[#07463f] text-[#fff8ec]',
    'bg-[#8a2c0d] text-[#fff8ec]',
    'bg-[#2b2a6b] text-[#fff8ec]',
    'bg-[#bfe6dc] text-[#07463f]',
];

/** Icons are not made larger than this, and small ones keep their own size so that they stay sharp. */
const ICON_SIZE = 32;

function colorOf(title: string): string {
    return colors[(title.charCodeAt(0) + title.length) % colors.length];
}

/**
 * The icon of a feed on a large tile, or its initials when the website has no icon.
 */
export function FeedTile({
    title,
    url,
    className,
}: {
    title: string;
    url: string | null;
    className?: string;
}) {
    /** The width of the icon, or 0 when it could not be loaded. */
    const [width, setWidth] = useState<number | null>(null);

    const hasNoIcon = url === null || width === 0;

    // An icon can be ready before React is, and then there is no event for it.
    const check = (image: HTMLImageElement | null) => {
        if (image?.complete) {
            setWidth(image.naturalWidth);
        }
    };

    return (
        <span
            aria-hidden="true"
            className={cn(
                'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border font-display text-lg',
                hasNoIcon
                    ? `border-transparent ${colorOf(title)}`
                    : 'bg-white dark:bg-[#ece9df]',
                className,
            )}
        >
            {hasNoIcon ? (
                initials(title)
            ) : (
                <img
                    ref={check}
                    src={url}
                    alt=""
                    width={ICON_SIZE}
                    height={ICON_SIZE}
                    loading="lazy"
                    onLoad={(event) =>
                        setWidth(event.currentTarget.naturalWidth)
                    }
                    onError={() => setWidth(0)}
                    style={{ width: Math.min(width ?? ICON_SIZE, ICON_SIZE) }}
                    className="h-auto rounded-sm"
                />
            )}
        </span>
    );
}
