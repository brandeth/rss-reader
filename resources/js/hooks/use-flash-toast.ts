import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { undoMarkAllAsRead } from '@/lib/read-state';
import type { FlashToast } from '@/types/ui';

export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            const { undoUrl } = data;
            const listUrl = window.location.href;

            toast[data.type](
                data.message,
                undoUrl
                    ? {
                          duration: 10000,
                          action: {
                              label: 'Undo',
                              onClick: (event) => {
                                  // The button disappears, so focus returns to where it was before.
                                  event.currentTarget.blur();
                                  undoMarkAllAsRead(undoUrl, listUrl);
                              },
                          },
                      }
                    : undefined,
            );
        });
    }, []);
}
