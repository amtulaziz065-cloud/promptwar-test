import { PageHeader } from '@/components/layout';
import { Alert, Badge, SkeletonCard } from '@/components/ui';
import { BusinessProfileForm } from '@/features/business-profile/BusinessProfileForm';
import { useBusiness } from '@/hooks/useBusiness';

export function BusinessProfilePage() {
  const { business, loading, error } = useBusiness();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Profile"
        description="Your store identity, local market context, and monthly marketing budget."
        badge={
          business ? (
            <Badge variant="success">Profile Active</Badge>
          ) : (
            <Badge variant="warning">Setup Needed</Badge>
          )
        }
      />

      {error && (
        <Alert variant="danger" title="Error loading business profile">
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SkeletonCard lines={6} />
          </div>
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <BusinessProfileForm />
      )}
    </div>
  );
}
