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
