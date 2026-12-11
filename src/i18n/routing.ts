import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'ar'],
  defaultLocale: 'en',
  localePrefix: 'always',
  // `/` → /en or /ar from Accept-Language (then the NEXT_LOCALE cookie).
  localeDetection: true,
  // No hreflang `link` response header from the proxy: buildMetadata() already emits the alternates as
  // <link rel="alternate"> tags. The header was copied into the cached page headers on every background
  // regeneration and appended again on each request, growing without bound (/en reached 30 KB of headers
  // and nginx answered 502 "upstream sent too big header").
  alternateLinks: false,
});

export type AppLocale = (typeof routing.locales)[number];

export const isRtl = (locale: string): boolean => locale === 'ar';
