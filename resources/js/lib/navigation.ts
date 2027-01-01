import { Bookmark, Compass, Newspaper, Rows3, Search } from 'lucide-react';
import { dashboard, digest, discover, saved, search } from '@/routes';
import type { NavItem } from '@/types';

/** The main pages that phones have in the menu at the bottom. */
export const mobileNavItems: NavItem[] = [
    { title: 'All Items', href: dashboard(), icon: Rows3 },
    { title: 'Digest', href: digest(), icon: Newspaper },
    { title: 'Saved', href: saved(), icon: Bookmark },
    { title: 'Search', href: search(), icon: Search },
];

/** Phones have Discover in the panel with the feeds. */
export const mainNavItems: NavItem[] = [
    ...mobileNavItems,
    { title: 'Discover', href: discover(), icon: Compass },
];
