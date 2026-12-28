import { Moon, Sun } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';

export function ThemeSwitch(props: ComponentProps<typeof Button>) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const next = resolvedAppearance === 'dark' ? 'light' : 'dark';
    const Icon = next === 'dark' ? Moon : Sun;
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
            <Icon aria-hidden="true" className="size-5" />
        </Button>
    );
}
