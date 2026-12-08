import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/layout';
import { Alert, Badge, Button, SkeletonCard } from '@/components/ui';
import { BusinessProfileForm } from '@/features/business-profile/BusinessProfileForm';
import { useBusiness } from '@/hooks/useBusiness';

export function BusinessProfilePage() {
  const { business, loading, error, refreshBusiness } = useBusiness();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Profile"
        description="Your store identity, local market context, and monthly marketing budget."
        badge={
          business ? (
            <Badge variant="success">Profile Active</Badge>
          ) : error ? (
            <Badge variant="danger">Load Error</Badge>
          ) : (
            <Badge variant="warning">Setup Needed</Badge>
          )
        }
      />

      {error && (
        <Alert variant="danger" title="Error loading business profile">
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="secondary"
              size="sm"
              pill
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => refreshBusiness()}
            >
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SkeletonCard lines={6} />
          </div>
          <SkeletonCard lines={4} />
        </div>
      ) : error ? null : (
        <BusinessProfileForm />
      )}
    </div>
  );
}
