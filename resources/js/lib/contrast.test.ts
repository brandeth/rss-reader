import { readFileSync } from 'node:fs';
import { expect, test } from 'vite-plus/test';

const css = readFileSync('resources/css/app.css', 'utf8');

function colorsOf(selector: string): Record<string, string> {
    const start = css.indexOf(`\n${selector} {`);

    expect(start, `${selector} is missing`).toBeGreaterThan(-1);

    return Object.fromEntries(
        [
            ...css
                .slice(start, css.indexOf('\n}', start))
                .matchAll(/--([\w-]+): (#[0-9a-f]{6});/g),
        ].map(([, name, color]) => [name, color]),
    );
}

function luminance(color: string): number {
    const [red, green, blue] = [1, 3, 5].map((start) => {
        const value = parseInt(color.slice(start, start + 2), 16) / 255;

        return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The WCAG contrast ratio, from 1 to 21. */
function contrast(first: string, second: string): number {
    const [darker, lighter] = [luminance(first), luminance(second)].sort(
        (a, b) => a - b,
    );

    return (lighter + 0.05) / (darker + 0.05);
}

const textPairs = [
    ...[
        'background',
        'card',
        'popover',
        'sidebar',
        'muted',
        'selected',
        'notice',
    ].flatMap((surface) =>
        ['foreground', 'muted-foreground'].map((text) => [text, surface]),
    ),
    ...['background', 'card', 'sidebar'].flatMap((surface) =>
        [
            'subtle-foreground',
            'primary',
            'destructive-foreground',
            'success',
            'warning',
            'signal',
        ].map((text) => [text, surface]),
    ),
    ['primary-foreground', 'primary'],
    ['primary-foreground', 'primary-hover'],
    ['sidebar-primary-foreground', 'sidebar-primary'],
    ['selected-foreground', 'selected'],
];

const themes = {
    light: { selectors: [':root'], text: 4.5 },
    'light landing page': {
        selectors: [
            ':root',
            ":root:has(.landing):not(.dark, [data-contrast='high'])",
        ],
        text: 4.5,
    },
    dark: { selectors: [':root', '.dark'], text: 4.5 },
    'dark landing page': {
        selectors: [
            ':root',
            '.dark',
            ".dark:has(.landing):not([data-contrast='high'])",
        ],
        text: 4.5,
    },
    'light, high contrast': {
        selectors: [':root', "[data-contrast='high']"],
        text: 7,
    },
    'dark, high contrast': {
        selectors: [
            ':root',
            '.dark',
            "[data-contrast='high']",
            ".dark[data-contrast='high']",
        ],
        text: 7,
    },
};

test.each(Object.entries(themes))(
    'text is readable in the %s theme',
    (_, { selectors, text }) => {
        const colors = Object.assign({}, ...selectors.map(colorsOf)) as Record<
            string,
            string
        >;
        const tooLow = [
            ...textPairs.map(([first, second]) => [first, second, text]),
            // White text is part of the destructive button.
            ['white', 'destructive', text],
            // Controls and the focus outline need less than text.
            ['input', 'background', 3],
            ['ring', 'background', 3],
            ['ring', 'sidebar', 3],
            ['unread', 'background', 3],
        ]
            .map(([first, second, minimum]) => ({
                pair: `${first} on ${second}`,
                ratio: contrast(
                    first === 'white' ? '#ffffff' : colors[first],
                    colors[second],
                ),
                minimum: Number(minimum),
            }))
            .filter(({ ratio, minimum }) => !(ratio >= minimum));

        expect(tooLow).toEqual([]);
    },
);
