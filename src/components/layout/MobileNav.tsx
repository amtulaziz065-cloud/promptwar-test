import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { APP_NAV_ITEMS, MOBILE_PRIMARY_TABS } from '@/config/navigation';
import { cn } from '@/lib/cn';
import { BrandLogo } from './BrandLogo';
import { Badge } from '@/components/ui';

interface MobileNavProps {
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
}

export function MobileNav({ drawerOpen, onOpenDrawer, onCloseDrawer }: MobileNavProps) {
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  return (
    <>
      {/* Sticky Bottom Quick-Nav Bar (Mobile only) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-line-subtle bg-surface-sidebar/95 px-2 backdrop-blur-md md:hidden"
      >
        {MOBILE_PRIMARY_TABS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-medium transition-colors',
                  isActive ? 'text-brand-600 dark:text-brand-400' : 'text-ink-muted hover:text-ink-primary'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={onOpenDrawer}
          aria-expanded={drawerOpen}
          aria-label="Open more navigation options"
          className="flex flex-col items-center justify-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-medium text-ink-muted hover:text-ink-primary"
        >
          <Menu className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Slide-Over Full Navigation Drawer (Mobile only) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="fixed inset-0 bg-surface-overlay backdrop-blur-sm" onClick={onCloseDrawer} />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-surface-sidebar p-4 shadow-modal">
            <div className="mb-4 flex items-center justify-between border-b border-line-subtle pb-3">
              <BrandLogo />
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto">
              <ul className="space-y-1">
                {APP_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={onCloseDrawer}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                            isActive
                              ? 'border border-line-brand bg-brand-500/12 text-ink-primary'
                              : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon className={cn('h-4 w-4', isActive ? 'text-brand-400' : 'text-ink-muted')} />
                            <span className="flex-1">{item.label}</span>
                            {item.badge && <Badge variant="brand">{item.badge}</Badge>}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
