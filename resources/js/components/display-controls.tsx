import { useId } from 'react';
import { useDisplaySettings } from '@/hooks/use-display-settings';
import { displayOptions } from '@/lib/display-settings';
import type { DisplaySettings } from '@/lib/display-settings';

type Control<Name extends keyof DisplaySettings> = {
    legend: string;
    /** In the order they are shown. */
    options: { value: DisplaySettings[Name]; label: string }[];
    help?: string;
};

const controls: { [Name in keyof DisplaySettings]: Control<Name> } = {
    contrast: {
        legend: 'Contrast',
        options: [
            { value: 'device', label: 'Same as device' },
            { value: 'standard', label: 'Standard' },
            { value: 'high', label: 'High' },
        ],
        help: 'High contrast works with the light and the dark theme.',
    },
    scenery: {
        legend: 'Moving scenery',
        options: [
            { value: 'device', label: 'Same as device' },
            { value: 'still', label: 'Off' },
        ],
        help: 'Small movements in the pictures of the sea. They are always off when your device asks for reduced motion.',
    },
    font: {
        legend: 'Font',
        options: [
            { value: 'serif', label: 'Serif' },
            { value: 'sans', label: 'Sans-serif' },
            { value: 'lexend', label: 'Lexend' },
        ],
        help: 'Lexend has wide, simple letters that some people with dyslexia find easier to read. It is used in the whole app. The others only change articles.',
    },
    textSize: {
        legend: 'Text size',
        options: [
            { value: 'small', label: 'Small' },
            { value: 'standard', label: 'Standard' },
            { value: 'large', label: 'Large' },
            { value: 'larger', label: 'Larger' },
        ],
    },
    lineSpacing: {
        legend: 'Line spacing',
        options: [
            { value: 'standard', label: 'Standard' },
            { value: 'wide', label: 'Wide' },
            { value: 'wider', label: 'Wider' },
        ],
    },
    lineWidth: {
        legend: 'Line length',
        options: [
            { value: 'narrow', label: 'Short' },
            { value: 'standard', label: 'Standard' },
            { value: 'wide', label: 'Long' },
        ],
    },
};

function Choice<Name extends keyof typeof displayOptions>({
    name,
}: {
    name: Name;
}) {
    const id = useId();
    const { settings, updateSettings } = useDisplaySettings();
    const { legend, options, help } = controls[name];

    return (
        <fieldset aria-describedby={help && `${id}-help`}>
            <legend className="pb-2 text-sm font-medium">{legend}</legend>
            <div className="flex flex-wrap gap-2">
                {options.map(({ value, label }) => (
                    <label
                        key={value}
                        className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm has-checked:border-primary has-checked:bg-selected pointer-coarse:min-h-11"
                    >
                        <input
                            type="radio"
                            name={`${id}-${name}`}
                            checked={settings[name] === value}
                            onChange={() => updateSettings({ [name]: value })}
                            className="size-4 accent-primary"
                        />
                        {label}
                    </label>
                ))}
            </div>
            {help && (
                <p
                    id={`${id}-help`}
                    className="pt-2 text-sm text-muted-foreground"
                >
                    {help}
                </p>
            )}
        </fieldset>
    );
}

export function ContrastControl() {
    return <Choice name="contrast" />;
}

export function SceneryControl() {
    return <Choice name="scenery" />;
}

/**
 * The settings for reading articles. Changes show right away, and are kept on this device.
 */
export function ReadingControls() {
    return (
        <div className="space-y-5">
            <Choice name="font" />
            <Choice name="textSize" />
            <Choice name="lineSpacing" />
            {/* Phones are narrower than the shortest lines. */}
            <div className="max-sm:hidden">
                <Choice name="lineWidth" />
            </div>
        </div>
    );
}
