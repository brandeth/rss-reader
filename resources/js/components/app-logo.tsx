import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <>
            <span className="flex size-8 shrink-0 items-center justify-center">
                <AppLogoIcon className="size-8 fill-current text-brand" />
            </span>
            <span className="truncate font-display text-xl leading-8 font-normal">
                {name}
            </span>
        </>
    );
}
