import { Link, router } from '@inertiajs/react';
import { Keyboard, LogIn, LogOut, Settings, UserPlus } from 'lucide-react';
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { runShortcut } from '@/lib/shortcuts';
import { login, logout, register } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import type { User } from '@/types';

type Props = {
    user: User;
};

export function UserMenuContent({ user }: Props) {
    const cleanup = useMobileNavigation();

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                {user.is_guest && (
                    <>
                        <DropdownMenuItem asChild>
                            <Link
                                className="block w-full cursor-pointer"
                                href={register()}
                                onClick={cleanup}
                            >
                                <UserPlus className="mr-2" />
                                Sign up
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link
                                className="block w-full cursor-pointer"
                                href={login()}
                                onClick={cleanup}
                            >
                                <LogIn className="mr-2" />
                                Log in
                            </Link>
                        </DropdownMenuItem>
                    </>
                )}
                <DropdownMenuItem asChild>
                    <Link
                        className="block w-full cursor-pointer"
                        href={user.is_guest ? editAppearance() : edit()}
                        prefetch
                        onClick={cleanup}
                    >
                        <Settings className="mr-2" />
                        {user.is_guest ? 'Appearance' : 'Settings'}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                    className="cursor-pointer pointer-coarse:hidden"
                    onSelect={() => runShortcut('?')}
                >
                    <Keyboard className="mr-2" />
                    Keyboard shortcuts
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link
                    className="block w-full cursor-pointer"
                    href={logout()}
                    as="button"
                    onClick={handleLogout}
                    data-test="logout-button"
                >
                    <LogOut className="mr-2" />
                    {user.is_guest ? 'End session and delete data' : 'Log out'}
                </Link>
            </DropdownMenuItem>
        </>
    );
}
