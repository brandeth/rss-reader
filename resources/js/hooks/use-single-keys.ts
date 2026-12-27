import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'single-key-shortcuts';
const listeners = new Set<() => void>();

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const isEnabled = (): boolean => localStorage.getItem(STORAGE_KEY) !== 'off';

const setEnabled = (value: boolean): void => {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off');
    listeners.forEach((listener) => listener());
};

/**
 * Whether shortcuts without Ctrl or Cmd work on this device. Speech input and accidental
 * key presses can trigger them, so people must be able to turn them off (WCAG 2.1.4).
 */
export function useSingleKeys() {
    const areSingleKeysOn = useSyncExternalStore(
        subscribe,
        isEnabled,
        () => true,
    );

    return { areSingleKeysOn, setSingleKeysOn: setEnabled };
}
