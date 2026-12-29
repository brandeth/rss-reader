import { useCallback, useSyncExternalStore } from 'react';
import { useDisplaySettings } from '@/hooks/use-display-settings';

/** Whether scenery may move: the device has to match the query, and nobody turned the movement off in the settings. */
export function useMovingScenery(query: string): boolean {
    const { settings } = useDisplaySettings();
    const subscribe = useCallback(
        (listener: () => void) => {
            const media = window.matchMedia(query);
            media.addEventListener('change', listener);

            return () => media.removeEventListener('change', listener);
        },
        [query],
    );
    const isAllowed = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
        () => false,
    );

    return isAllowed && settings.scenery !== 'still';
}
