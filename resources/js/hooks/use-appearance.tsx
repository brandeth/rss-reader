import { useSyncExternalStore } from 'react';

export type ResolvedAppearance = 'light' | 'dark';
export type Appearance = ResolvedAppearance | 'system';

export type UseAppearanceReturn = {
    readonly appearance: Appearance;
    readonly resolvedAppearance: ResolvedAppearance;
    readonly updateAppearance: (mode: Appearance) => void;
};

export type AppearanceChange = {
    /** The theme that is on its way. */
    to: ResolvedAppearance;
    /** Whether someone chose the theme here, instead of on their device. */
    isChoice: boolean;
    /** Show the theme. */
    apply: () => void;
};

const listeners = new Set<() => void>();
let currentAppearance: Appearance = 'system';
let shownAppearance: ResolvedAppearance | null = null;
let runChange: ((change: AppearanceChange) => void) | null = null;

const prefersDark = (): boolean => {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const setCookie = (name: string, value: string, days = 365): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

const getStoredAppearance = (): Appearance => {
    if (typeof window === 'undefined') {
        return 'system';
    }

    return (localStorage.getItem('appearance') as Appearance) || 'system';
};

const isDarkMode = (appearance: Appearance): boolean => {
    return appearance === 'dark' || (appearance === 'system' && prefersDark());
};

const resolve = (appearance: Appearance): ResolvedAppearance =>
    isDarkMode(appearance) ? 'dark' : 'light';

const applyTheme = (appearance: Appearance): void => {
    if (typeof document === 'undefined') {
        return;
    }

    shownAppearance = resolve(appearance);
    const isDark = shownAppearance === 'dark';

    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
};

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const notify = (): void => listeners.forEach((listener) => listener());

const mediaQuery = (): MediaQueryList | null => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.matchMedia('(prefers-color-scheme: dark)');
};

const changeTheme = (isChoice: boolean): void => {
    const to = resolve(currentAppearance);
    const apply = () => {
        applyTheme(currentAppearance);
        notify();
    };

    if (runChange && to !== shownAppearance) {
        // The choice itself is already made, only its colors can come later.
        notify();
        runChange({ to, isChoice, apply });
    } else {
        apply();
    }
};

const handleSystemThemeChange = (): void => changeTheme(false);

/**
 * Let a page decide how it changes from one theme to the other. Returns a function that ends this.
 */
export function onAppearanceChange(
    run: (change: AppearanceChange) => void,
): () => void {
    runChange = run;

    return () => {
        runChange = null;
        applyTheme(currentAppearance);
        notify();
    };
}

export function initializeTheme(): void {
    if (typeof window === 'undefined') {
        return;
    }

    if (!localStorage.getItem('appearance')) {
        localStorage.setItem('appearance', 'system');
        setCookie('appearance', 'system');
    }

    currentAppearance = getStoredAppearance();
    applyTheme(currentAppearance);

    // Set up system theme change listener
    mediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

export function useAppearance(): UseAppearanceReturn {
    const appearance: Appearance = useSyncExternalStore(
        subscribe,
        () => currentAppearance,
        () => 'system',
    );

    const resolvedAppearance: ResolvedAppearance = useSyncExternalStore(
        subscribe,
        () => shownAppearance ?? resolve(currentAppearance),
        () => 'light',
    );

    const updateAppearance = (mode: Appearance): void => {
        currentAppearance = mode;

        // Store in localStorage for client-side persistence...
        localStorage.setItem('appearance', mode);

        // Store in cookie for SSR...
        setCookie('appearance', mode);

        changeTheme(true);
    };

    return { appearance, resolvedAppearance, updateAppearance } as const;
}
