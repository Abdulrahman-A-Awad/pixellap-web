import type { Site } from '@/lib/api/types';

/** Main navigation, in display order. Labels are ui_strings keys (GET /site). */
export const NAV_ITEMS = [
  { href: '/', label: 'nav.home' },
  { href: '/services', label: 'nav.services' },
  { href: '/work', label: 'nav.work' },
  { href: '/about', label: 'nav.about' },
  { href: '/contact', label: 'nav.contact' },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];

/** The items to show: "Our work" only while at least one project is visible (`site.nav.has_work`). */
export function navItems(site: Site): NavItem[] {
  return NAV_ITEMS.filter((item) => item.href !== '/work' || site.nav.has_work);
}

export function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
