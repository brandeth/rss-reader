import { Moon, Sun } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';

/**
 * Shows a sun or a moon, unless it gets another picture.
 */
export function ThemeSwitch({
    children,
    ...props
}: ComponentProps<typeof Button>) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const next = resolvedAppearance === 'dark' ? 'light' : 'dark';
    const label = `Switch to ${next} theme`;

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            onClick={() => updateAppearance(next)}
            {...props}
        >
            {/* The styles choose the icon, because the server does not know the theme. */}
            {children ?? (
                <>
                    <Moon aria-hidden="true" className="size-5 dark:hidden" />
                    <Sun
                        aria-hidden="true"
                        className="hidden size-5 dark:block"
                    />
                </>
            )}
        </Button>
    );
}
