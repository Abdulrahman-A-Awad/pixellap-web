'use client';

import { ArrowRight, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Logo } from '@/components/brand/Logo';
import { BrandIcon } from '@/components/brand/BrandIcons';
import { useSite } from '@/components/providers/SiteProvider';
import { buttonClasses } from '@/components/ui/Button';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { lockScroll } from '@/lib/motion/lenis';
import { whatsappUrl } from '@/lib/site/settings';
import { LanguageSwitch } from './LanguageSwitch';
import { isActive, navItems } from './nav';
import { ThemeToggle } from './ThemeToggle';

const EASE = [0.16, 1, 0.3, 1] as const;

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Menu (≤ 1023px) as a glass sheet that drops from the navbar pill: dimmed + blurred page behind,
 * translucent panel (same glass as the pill), large staggered links, then the CTA + WhatsApp and the
 * language pill + theme toggle. Focus trap, Esc / close button / backdrop tap, page scroll locked.
 */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { site, t } = useSite();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const whatsapp = whatsappUrl(site.settings);
  const items = navItems(site);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      lockScroll(false);
    };
  }, [open]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-menu"
            id="mobile-menu"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('misc.menu')}
            data-lenis-prevent
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 1 }}
            exit={{ opacity: 1, transition: { duration: 0.3 } }}
          >
            {/* Backdrop: dims + blurs the page; tap closes. */}
            <motion.div
              aria-hidden="true"
              onClick={onClose}
              className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            />

            <motion.div
              className="glass-sheet absolute inset-x-3 top-3 flex max-h-[calc(100svh-24px)] origin-top flex-col overflow-y-auto"
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97, transition: { duration: 0.22, ease: EASE } }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            >
              <div className="flex h-(--pill-h) shrink-0 items-center justify-between ps-5 pe-2">
                <Logo variant="horizontal" height={30} alt={site.settings.site_name} />
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-press inline-flex size-11 items-center justify-center rounded-pill hover:bg-surface-2"
                >
                  <X aria-hidden="true" className="size-6" />
                  <span className="sr-only">{t('misc.close')}</span>
                </button>
              </div>

              <nav aria-label={t('misc.main_navigation')} className="px-5 pt-2 pb-6">
                <ul className="flex flex-col">
                  {items.map((item, index) => {
                    const active = isActive(pathname, item.href);
                    return (
                      <motion.li
                        key={item.href}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: EASE, delay: 0.06 + index * 0.06 }}
                      >
                        <Link
                          href={item.href}
                          onClick={onClose}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'border-glass flex items-center gap-3.5 border-b py-3.5 text-[1.75rem] leading-tight font-bold transition-colors',
                            active ? 'text-link' : 'text-text hover:text-link',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'size-2.5 rounded-[3px] transition-colors',
                              active ? 'bg-primary' : 'bg-border',
                            )}
                          />
                          {t(item.label)}
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>

              <motion.div
                className="flex flex-col gap-5 px-5 pb-5"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE, delay: 0.06 + items.length * 0.06 }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Link href="/contact" onClick={onClose} className={buttonClasses('primary', 'w-full')}>
                    {t('actions.start_project')}
                    <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                  </Link>
                  {whatsapp && (
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClasses('outline', 'w-full')}
                    >
                      <BrandIcon name="whatsapp" className="size-4.5 text-whatsapp" />
                      {t('contact.whatsapp')}
                    </a>
                  )}
                </div>
                <div className="flex items-center justify-between gap-4">
                  <LanguageSwitch onNavigate={onClose} />
                  <ThemeToggle className="border border-border" />
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
