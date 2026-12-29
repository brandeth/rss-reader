import { Moon, Sun } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';

/**
 * Shows a sun or a moon, unless something else on the page already does.
 */
export function ThemeSwitch({
    hasIcon = true,
    ...props
}: ComponentProps<typeof Button> & { hasIcon?: boolean }) {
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
            {hasIcon && (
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
