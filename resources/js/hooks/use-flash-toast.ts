import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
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

            toast[data.type](
                data.message,
                undoUrl
                    ? {
                          duration: 10000,
                          action: {
                              label: 'Undo',
                              onClick: () =>
                                  router.delete(undoUrl, {
                                      preserveScroll: true,
                                  }),
                          },
                      }
                    : undefined,
            );
        });
    }, []);
}
