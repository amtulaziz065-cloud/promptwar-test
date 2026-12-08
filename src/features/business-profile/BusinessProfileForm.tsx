import React, { useEffect, useState } from 'react';
import { Save, Store } from 'lucide-react';
import { Alert, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Select, Textarea } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/errors';
import { formatINR } from '@/lib/formatters';
import { parseNonNegativeNumber } from '@/lib/validators';
import { upsertBusiness } from '@/services/businessService';

const BUSINESS_CATEGORIES = [
  { value: 'Café & Bakery', label: 'Café & Bakery' },
  { value: 'Boutique & Apparel', label: 'Boutique & Apparel' },
  { value: 'Home Kitchen & Tiffin', label: 'Home Kitchen & Tiffin' },
  { value: 'Handicrafts & Jewellery', label: 'Handicrafts & Jewellery' },
  { value: 'Salon & Wellness', label: 'Salon & Wellness' },
  { value: 'Grocery & Kirana', label: 'Grocery & Kirana' },
  { value: 'Other Local Business', label: 'Other Local Business' },
];

export function BusinessProfileForm() {
  const { user } = useAuth();
  const { business, setBusiness } = useBusiness();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Café & Bakery');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [budget, setBudget] = useState('5000');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!business) return;
    setName(business.name);
    setCategory(business.category);
    setLocation(business.location);
    setDescription(business.description);
    setContact(business.contact);
    setTargetAudience(business.target_audience);
    setBudget(String(business.monthly_marketing_budget));
  }, [business]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = 'Business name must be at least 2 characters.';
    if (location.trim().length < 2) nextErrors.location = 'Please enter your city or neighbourhood.';
    if (description.trim().length < 10) {
      nextErrors.description = 'Add a short description (at least 10 characters) so AI can tailor copy.';
    }
    if (Number(budget) < 0 || Number.isNaN(Number(budget))) {
      nextErrors.budget = 'Monthly budget cannot be negative.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const saved = await upsertBusiness(
        user.id,
        {
          name,
          category,
          location,
          description,
          contact,
          target_audience: targetAudience,
          monthly_marketing_budget: parseNonNegativeNumber(budget, 0),
        },
        business?.id,
        user.email || ''
      );
      setBusiness(saved);
      toast({
        variant: 'success',
        title: business ? 'Business profile updated' : 'Business profile created',
        description: `${saved.name} is saved securely.`,
      });
    } catch (err) {
      console.error('Business profile save error:', err);
      toast({
        variant: 'error',
        title: 'Unable to save business profile',
        description: getErrorMessage(err, 'Please try again.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2" padding="lg">
        <CardHeader>
          <div>
            <CardTitle>{business ? 'Edit Business Details' : 'Register Your Business'}</CardTitle>
            <CardDescription>
              MarketMate AI uses these details across Photo-to-Marketing AI, Customer Finder, and 7-Day Autopilot.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Business Name *"
                placeholder="e.g. Filter & Crumb Bakery"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
              />
              <Select
                label="Category *"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={BUSINESS_CATEGORIES}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Location (City / Area) *"
                placeholder="e.g. Indiranagar, Bengaluru"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                error={errors.location}
              />
              <Input
                label="Monthly Marketing Budget (₹)"
                type="number"
                min={0}
                step="100"
                placeholder="5000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                error={errors.budget}
              />
            </div>

            <Input
              label="Contact (WhatsApp / Phone / Instagram)"
              placeholder="e.g. +91 98765 43210 · @filterandcrumb"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />

            <Textarea
              label="Business Description *"
              rows={3}
              placeholder="What do you sell, what makes it special, and why do local customers love you?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={errors.description}
            />

            <Textarea
              label="Target Audience"
              rows={2}
              placeholder="e.g. Young professionals, college students, weekend brunch families within 5 km"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" pill isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
                {business ? 'Save Changes' : 'Create Business Profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card glow padding="lg">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-line-brand bg-brand-500/15 text-brand-400">
            <Store className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-ink-primary">
            {name.trim() || 'Your Business Preview'}
          </h3>
          <p className="mt-0.5 text-xs text-brand-400">
            {category} {location.trim() ? `· ${location.trim()}` : ''}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
            {description.trim() || 'Add your business story on the left to personalize all generated AI content.'}
          </p>
          <div className="mt-4 space-y-2 border-t border-line-subtle pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-muted">Monthly Budget</span>
              <span className="tabular-nums font-semibold text-ink-primary">
                {formatINR(parseNonNegativeNumber(budget, 0))}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Contact</span>
              <span className="truncate font-medium text-ink-secondary">{contact || '—'}</span>
            </div>
          </div>
        </Card>

        <Alert variant="info" title="Row-Level Security Active">
          Your business profile is private to your account via Supabase PostgreSQL RLS policies.
        </Alert>
      </div>
    </div>
  );
}
