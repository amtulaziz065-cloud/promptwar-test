import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNav } from './MobileNav';

export function AppShell({ children }: { children?: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-surface-canvas text-ink-primary">
      <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />

      <div className="relative flex min-w-0 flex-1 flex-col bg-aurora">
        <TopBar onOpenMobileMenu={() => setMobileDrawerOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 md:px-6 md:pb-8">
          {children ?? <Outlet />}
        </main>
      </div>

      <MobileNav
        drawerOpen={mobileDrawerOpen}
        onOpenDrawer={() => setMobileDrawerOpen(true)}
        onCloseDrawer={() => setMobileDrawerOpen(false)}
      />
    </div>
  );
}
