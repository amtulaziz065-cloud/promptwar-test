import { NavLink, useNavigate } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Sparkles } from 'lucide-react';
import { APP_NAV_ITEMS, type NavItem } from '@/config/navigation';
import { cn } from '@/lib/cn';
import { BrandLogo } from './BrandLogo';
import { Badge } from '@/components/ui';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const GROUP_LABELS: Record<NavItem['group'], string> = {
  core: 'Workspace',
  ai: 'AI Studio',
  growth: 'Growth & Insights',
  system: 'Account',
};

const GROUPS: NavItem['group'][] = ['core', 'ai', 'growth', 'system'];

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const navigate = useNavigate();

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        'hidden md:flex md:flex-col md:shrink-0 border-r border-line-subtle bg-surface-sidebar transition-all duration-200',
        collapsed ? 'w-[76px]' : 'w-[248px]'
      )}
    >
      {/* Brand + Collapse Header */}
      <div className="flex h-16 items-center justify-between border-b border-line-subtle px-4">
        <NavLink to="/app/dashboard" className="rounded-md focus-visible:outline-none">
          <BrandLogo compact={collapsed} />
        </NavLink>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink-primary"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {GROUPS.map((group) => {
          const items = APP_NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  {GROUP_LABELS[group]}
                </p>
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] font-medium transition-all duration-150',
                            collapsed && 'justify-center px-0',
                            isActive
                              ? 'border border-line-brand bg-brand-500/12 text-ink-primary shadow-card'
                              : 'border border-transparent text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={cn(
                                'h-4 w-4 shrink-0 transition-colors',
                                isActive ? 'text-brand-600 dark:text-brand-400' : 'text-ink-muted group-hover:text-ink-primary'
                              )}
                            />
                            {!collapsed && (
                              <>
                                <span className="truncate flex-1">{item.label}</span>
                                {item.badge && (
                                  <Badge variant="brand" className="px-1.5 py-0 text-[10px]">
                                    {item.badge}
                                  </Badge>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Bottom AI Spotlight Card (Aivora-inspired) */}
      <div className="border-t border-line-subtle p-3">
        {collapsed ? (
          <button
            type="button"
            onClick={() => navigate('/app/photo-ai')}
            title="Launch Photo-to-Marketing AI"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-line-brand bg-brand-500/15 text-brand-600 dark:text-brand-400 transition-transform hover:scale-105"
          >
            <Sparkles className="h-4 w-4" />
          </button>
        ) : (
          <div className="relative overflow-hidden rounded-lg border border-line-brand bg-card-sheen bg-surface-elevated p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
              <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
              Photo-to-Marketing AI
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
              Turn any product photo into multilingual captions &amp; WhatsApp promos.
            </p>
            <button
              type="button"
              onClick={() => navigate('/app/photo-ai')}
              className="mt-3 w-full rounded-full bg-gradient-to-r from-emerald-500 to-brand-500 py-1.5 text-xs font-semibold text-ink-on-brand transition hover:brightness-110"
            >
              Create Campaign
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
