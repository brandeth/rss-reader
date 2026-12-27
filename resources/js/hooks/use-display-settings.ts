import { useSyncExternalStore } from 'react';
import {
    defaultDisplaySettings,
    parseDisplaySettings,
    toDataset,
} from '@/lib/display-settings';
import type { DisplaySettings } from '@/lib/display-settings';

const STORAGE_KEY = 'display-settings';
const listeners = new Set<() => void>();
let currentSettings = defaultDisplaySettings;

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const contrastQuery = () => window.matchMedia('(prefers-contrast: more)');

const applySettings = (): void => {
    Object.assign(
        document.documentElement.dataset,
        toDataset(currentSettings, contrastQuery().matches),
    );
};

const updateSettings = (changes: Partial<DisplaySettings>): void => {
    currentSettings = { ...currentSettings, ...changes };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSettings));
    applySettings();
    listeners.forEach((listener) => listener());
};

export function initializeDisplaySettings(): void {
    if (typeof window === 'undefined') {
        return;
    }

    currentSettings = parseDisplaySettings(localStorage.getItem(STORAGE_KEY));
    applySettings();
    contrastQuery().addEventListener('change', applySettings);
}

/**
 * How text and colors look on this device.
 */
export function useDisplaySettings() {
    const settings = useSyncExternalStore(
        subscribe,
        () => currentSettings,
        () => defaultDisplaySettings,
    );

    return { settings, updateSettings };
}
