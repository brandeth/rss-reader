/**
 * The first value of each setting is the default.
 */
export const displayOptions = {
    contrast: ['device', 'standard', 'high'],
    scenery: ['device', 'still'],
    font: ['serif', 'sans', 'lexend'],
    textSize: ['standard', 'small', 'large', 'larger'],
    lineSpacing: ['standard', 'wide', 'wider'],
    lineWidth: ['standard', 'narrow', 'wide'],
} as const;

export type DisplaySettings = {
    [
        Name in keyof typeof displayOptions
    ]: (typeof displayOptions)[Name][number];
};

export const defaultDisplaySettings: DisplaySettings = {
    contrast: 'device',
    scenery: 'device',
    font: 'serif',
    textSize: 'standard',
    lineSpacing: 'standard',
    lineWidth: 'standard',
};

/**
 * Read stored settings. Anything that is missing or unknown falls back to its default.
 */
export function parseDisplaySettings(stored: string | null): DisplaySettings {
    let values: unknown;

    try {
        values = JSON.parse(stored ?? '');
    } catch {
        return defaultDisplaySettings;
    }

    if (typeof values !== 'object' || values === null) {
        return defaultDisplaySettings;
    }

    const known = Object.entries(values).filter(
        ([name, value]) =>
            Object.hasOwn(displayOptions, name) &&
            (
                displayOptions[
                    name as keyof typeof displayOptions
                ] as readonly unknown[]
            ).includes(value),
    );

    return { ...defaultDisplaySettings, ...Object.fromEntries(known) };
}

/**
 * Get the data attributes that app.css uses. app.blade.php sets the same ones before the first paint.
 */
export function toDataset(
    settings: DisplaySettings,
    devicePrefersContrast: boolean,
): DisplaySettings {
    return {
        ...settings,
        contrast:
            settings.contrast === 'device' && devicePrefersContrast
                ? 'high'
                : settings.contrast,
    };
}
