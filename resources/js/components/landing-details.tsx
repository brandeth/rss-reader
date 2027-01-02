import type { RefObject } from 'react';
import { useEffect, useState } from 'react';
import { landingUrl, themes } from '@/components/landing-picture';
import { useIsVisible } from '@/hooks/use-is-visible';
import { useMovingScenery } from '@/hooks/use-moving-scenery';
import { afterEntrance, isDrawing } from '@/lib/landing-entrance';
import { findLayers, loadLayers, startLayers } from '@/lib/scene-layers';

/** The layers of both themes that are there already. */
function findAll(name: string): Record<string, string | undefined> {
    return Object.fromEntries(
        themes.map(({ theme, folder }) => [
            theme,
            findLayers(landingUrl(`${folder}/${name}-details.svg`)),
        ]),
    );
}

/**
 * What moves in a painting, such as the boat and the grass. It is a still picture until its layers are loaded, and stays so when nothing should move.
 */
export function LandingDetails({
    name,
    scene,
    width,
    height,
}: {
    name: string;
    /** The element of the whole painting. */
    scene: RefObject<HTMLElement | null>;
    width: number;
    height: number;
}) {
    const canMove = useMovingScenery('(prefers-reduced-motion: no-preference)');
    const isVisible = useIsVisible(scene);
    const [layers, setLayers] = useState(() => findAll(name));

    useEffect(() => {
        if (canMove && isVisible) {
            const show = () => setLayers(findAll(name));

            // Both themes, so that nothing has to be added while one fades into the other.
            Promise.all(
                themes.map(({ folder }) =>
                    loadLayers(landingUrl(`${folder}/${name}-details.svg`)),
                ),
            ).then(
                () => {
                    // They fit under the paper before the pencil starts, but not while it draws.
                    if (isDrawing()) {
                        afterEntrance(show);
                    } else {
                        show();
                    }
                },
                () => {},
            );
        }
    }, [canMove, isVisible, name]);

    const hasLayers = canMove && Object.values(layers).some(Boolean);

    // Not a layout effect: someone who comes back has the layers already, and those run before the element of the painting is known.
    useEffect(() => {
        if (hasLayers) {
            let stop = () => {};
            const stopWaiting = afterEntrance(() => {
                stop = startLayers(scene.current!);
            });

            return () => {
                stopWaiting();
                stop();
            };
        }
    }, [hasLayers, scene]);

    return themes.map(({ theme, folder }) => {
        const url = landingUrl(`${folder}/${name}-details.svg`);
        const content = canMove ? layers[theme] : undefined;

        return (
            <div
                key={theme}
                data-theme={theme}
                data-paused={isVisible ? undefined : ''}
                className="details"
            >
                {content ? (
                    <div
                        className="landing-layers"
                        dangerouslySetInnerHTML={{ __html: content }}
                    />
                ) : (
                    <img
                        loading="lazy"
                        src={url}
                        width={width}
                        height={height}
                        alt=""
                        className="absolute inset-0 size-full max-w-none object-cover"
                    />
                )}
            </div>
        );
    });
}
