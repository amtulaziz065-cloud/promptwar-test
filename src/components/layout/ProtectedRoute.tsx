import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Alert, Card, SkeletonCard } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

export function ProtectedRoute() {
  const { user, loading, configured } = useAuth();
  const location = useLocation();

  if (!configured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-canvas p-6 bg-aurora">
        <Card className="max-w-lg" padding="lg">
          <Alert variant="warning" title="Supabase environment variables not configured">
            <p className="mt-1">
              Create a <code className="rounded bg-surface-elevated px-1.5 py-0.5">.env.local</code>{' '}
              file in the project root using{' '}
              <code className="rounded bg-surface-elevated px-1.5 py-0.5">.env.example</code> (or add
              them in Vercel Project Settings → Environment Variables) and set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
            </p>
          </Alert>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    );
  }

  if (!user) {
    const intendedPath = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(intendedPath)}`}
        state={{ from: intendedPath }}
        replace
      />
    );
  }

  return <Outlet />;
}
