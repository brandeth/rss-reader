const addressPattern =
    /^(?:https?:\/\/)?((?:[\p{L}\p{N}_-]+\.)+(?:\p{L}{2,}|xn--[a-z0-9-]+))(?::\d+)?(?:[/?#]\S*)?$/iu;

/**
 * Get the name of the website when a text looks like a web address, such as "example.com/blog".
 */
export function addressHost(text: string): string | null {
    const host = addressPattern.exec(text.trim())?.[1];

    return host?.toLowerCase().replace(/^www\./, '') ?? null;
}
