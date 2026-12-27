import { expect, test } from 'vite-plus/test';
import {
    defaultDisplaySettings,
    parseDisplaySettings,
    toDataset,
} from '@/lib/display-settings';

test('stored settings are used, and the rest keep their defaults', () => {
    expect(
        parseDisplaySettings('{"textSize":"large","contrast":"high"}'),
    ).toEqual({
        ...defaultDisplaySettings,
        textSize: 'large',
        contrast: 'high',
    });
});

test.each([
    null,
    '',
    'not json',
    'null',
    '"large"',
    '{"textSize":"enormous"}',
    '{"unknown":"large","toString":"large"}',
])('unusable settings are ignored: %s', (stored) => {
    expect(parseDisplaySettings(stored)).toEqual(defaultDisplaySettings);
});

test('contrast follows the device until someone chooses', () => {
    const contrast = (
        choice: 'device' | 'standard' | 'high',
        device: boolean,
    ) =>
        toDataset({ ...defaultDisplaySettings, contrast: choice }, device)
            .contrast;

    expect(contrast('device', true)).toBe('high');
    expect(contrast('device', false)).toBe('device');
    expect(contrast('standard', true)).toBe('standard');
    expect(contrast('high', false)).toBe('high');
});
