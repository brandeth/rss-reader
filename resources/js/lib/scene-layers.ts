const loading = new Map<string, Promise<string>>();
const loaded = new Map<string, string>();

/**
 * Load the layers of a still picture. Without the element around them, they can move one by one, which is cheap, because the browser does not have to draw them again. Their size rules have to follow a container instead of the window.
 */
export function loadLayers(url: string): Promise<string> {
    const current = loading.get(url);

    if (current) {
        return current;
    }

    const request = fetch(url)
        .then(async (response) => {
            if (!response.ok) {
                throw new Error(`The scene failed to load: ${response.status}`);
            }

            const layers = (await response.text())
                .replace(/^<svg[^>]*>/, '')
                .replace(/<\/svg>\s*$/, '')
                .replaceAll('@media (', '@container (');
            loaded.set(url, layers);

            return layers;
        })
        .catch((error: unknown) => {
            loading.delete(url);

            throw error;
        });
    loading.set(url, request);

    return request;
}

/** The layers, if they are there already. */
export function findLayers(url: string): string | undefined {
    return loaded.get(url);
}

/**
 * Let the layers start slowly, like a breeze that picks up. They start where the still picture shows them, so a full speed from the first moment would look like a jump.
 */
export function startLayers(scene: HTMLElement): () => void {
    const duration = 1800;
    const animations = scene
        .getAnimations({ subtree: true })
        .filter(
            ({ effect }) =>
                effect instanceof KeyframeEffect &&
                effect.target?.closest('.landing-layers'),
        );
    const setSpeed = (speed: number) => {
        for (const animation of animations) {
            animation.playbackRate = speed;
        }
    };
    let start = 0;
    let frame = requestAnimationFrame(function speedUp(now) {
        start ||= now;
        const progress = Math.min(1, (now - start) / duration);
        setSpeed(progress ** 2 * (3 - 2 * progress));

        if (progress < 1) {
            frame = requestAnimationFrame(speedUp);
        }
    });
    setSpeed(0);

    return () => {
        cancelAnimationFrame(frame);
        setSpeed(1);
    };
}
