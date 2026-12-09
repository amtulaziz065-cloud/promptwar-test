import { useState } from 'react';
import { LogOut, Menu, Moon, Search, Sparkles, Sun, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { APP_NAV_ITEMS } from '@/config/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/errors';
import { Badge, Button } from '@/components/ui';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, profile, signOut } = useAuth();
  const { business } = useBusiness();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const displayName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Account';

  const matches = searchQuery.trim()
    ? APP_NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : [];

  const handleNavigateMatch = (path: string) => {
    setSearchQuery('');
    setSearchFocused(false);
    navigate(path);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      toast({ variant: 'info', title: 'Signed out' });
      navigate('/auth', { replace: true });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Sign out failed',
        description: getErrorMessage(err, 'Please try again.'),
      });
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line-subtle bg-surface-canvas/85 px-4 backdrop-blur-md md:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface-card text-ink-secondary hover:text-ink-primary md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="relative hidden w-full max-w-md sm:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches.length > 0) {
                e.preventDefault();
                handleNavigateMatch(matches[0].path);
              }
            }}
            placeholder="Jump to module (e.g. Products, Photo AI, Offers)..."
            aria-label="Quick jump to workspace module"
            className="h-9 w-full rounded-full border border-line-subtle bg-surface-card pl-10 pr-4 text-xs text-ink-primary placeholder:text-ink-muted transition-colors hover:border-line focus:border-brand-500 focus:outline-none"
          />

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-lg border border-line bg-surface-card p-1.5 shadow-modal">
              {matches.length === 0 ? (
                <p className="px-3 py-2 text-xs text-ink-muted">No matching workspace modules</p>
              ) : (
                matches.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleNavigateMatch(item.path)}
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs text-ink-primary transition-colors hover:bg-surface-elevated"
                    >
                      <Icon className="h-3.5 w-3.5 text-brand-400" />
                      <span className="flex-1 font-medium">{item.label}</span>
                      <span className="text-[10px] text-ink-muted">Enter ↵</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {business && (
          <Badge variant="brand" className="hidden lg:inline-flex">
            {business.name}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ai"
          size="sm"
          pill
          leftIcon={<Sparkles className="h-3.5 w-3.5" />}
          onClick={() => navigate('/app/photo-ai')}
          className="hidden sm:inline-flex"
        >
          Photo AI
        </Button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-subtle bg-surface-card text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => navigate('/app/settings')}
          aria-label="Account and settings"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-line-subtle bg-surface-card px-2.5 text-xs font-medium text-ink-primary transition-colors hover:border-line-strong"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500/20 text-brand-400">
            <User className="h-3.5 w-3.5" />
          </span>
          <span className="hidden max-w-[110px] truncate lg:inline">{displayName}</span>
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-subtle bg-surface-card text-ink-secondary transition-colors hover:border-status-danger/40 hover:text-status-danger"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
