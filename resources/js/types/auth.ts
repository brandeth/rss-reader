import type { ItemLayout, RefreshInterval } from '@/types/feeds';

export type User = {
    id: number;
    name: string;
    /** Only empty for guests. */
    email: string | null;
    avatar?: string;
    is_guest: boolean;
    layout: ItemLayout;
    refresh_interval: RefreshInterval;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    /** How long a guest session lasts without activity. Empty for everyone who is not a guest. */
    guestLifetime: string | null;
    hasClosedGuestMessage: boolean;
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
