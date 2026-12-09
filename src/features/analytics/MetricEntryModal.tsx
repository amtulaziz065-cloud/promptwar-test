import React, { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/errors';
import { parseNonNegativeNumber } from '@/lib/validators';
import { createCampaignMetric, updateCampaignMetric } from '@/services/analyticsService';
import type { CampaignMetric } from '@/types/database';

interface MetricEntryModalProps {
  open: boolean;
  onClose: () => void;
  businessId: string;
  metric: CampaignMetric | null;
  onSaved: () => void;
}

const PLATFORM_OPTIONS = [
  { value: 'Instagram', label: 'Instagram' },
  { value: 'WhatsApp', label: 'WhatsApp' },
  { value: 'Facebook', label: 'Facebook' },
  { value: 'Google Maps / Local', label: 'Google Maps / Local' },
  { value: 'Offline + QR', label: 'Offline + QR' },
];

export function MetricEntryModal({
  open,
  onClose,
  businessId,
  metric,
  onSaved,
}: MetricEntryModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [campaignName, setCampaignName] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [recordedDate, setRecordedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [impressions, setImpressions] = useState('0');
  const [reach, setReach] = useState('0');
  const [likes, setLikes] = useState('0');
  const [comments, setComments] = useState('0');
  const [shares, setShares] = useState('0');
  const [enquiries, setEnquiries] = useState('0');
  const [purchases, setPurchases] = useState('0');
  const [spend, setSpend] = useState('0');
  const [revenue, setRevenue] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (metric) {
      setCampaignName(metric.campaign_name);
      setPlatform(metric.platform);
      setRecordedDate(metric.recorded_date);
      setImpressions(String(metric.impressions));
      setReach(String(metric.reach));
      setLikes(String(metric.likes));
      setComments(String(metric.comments));
      setShares(String(metric.shares));
      setEnquiries(String(metric.enquiries));
      setPurchases(String(metric.purchases));
      setSpend(String(metric.spend));
      setRevenue(String(metric.revenue));
      setNotes(metric.notes);
    } else {
      setCampaignName('');
      setPlatform('Instagram');
      setRecordedDate(new Date().toISOString().slice(0, 10));
      setImpressions('0');
      setReach('0');
      setLikes('0');
      setComments('0');
      setShares('0');
      setEnquiries('0');
      setPurchases('0');
      setSpend('0');
      setRevenue('0');
      setNotes('');
    }
  }, [open, metric]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (campaignName.trim().length < 2) {
      setError('Campaign name must be at least 2 characters.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const payload = {
        campaign_name: campaignName.trim(),
        platform,
        recorded_date: recordedDate,
        impressions: parseNonNegativeNumber(impressions, 0),
        reach: parseNonNegativeNumber(reach, 0),
        likes: parseNonNegativeNumber(likes, 0),
        comments: parseNonNegativeNumber(comments, 0),
        shares: parseNonNegativeNumber(shares, 0),
        enquiries: parseNonNegativeNumber(enquiries, 0),
        purchases: parseNonNegativeNumber(purchases, 0),
        spend: parseNonNegativeNumber(spend, 0),
        revenue: parseNonNegativeNumber(revenue, 0),
        notes,
      };

      if (metric) {
        await updateCampaignMetric(user.id, metric.id, payload);
        toast({ variant: 'success', title: 'Campaign metrics updated' });
      } else {
        await createCampaignMetric(user.id, businessId, payload);
        toast({ variant: 'success', title: 'Campaign metrics logged' });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Failed to save metrics',
        description: getErrorMessage(err, 'Please try again.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={metric ? 'Edit Campaign Metrics' : 'Log Real Campaign Metrics'}
      description="Enter actual observed numbers from your Instagram, WhatsApp, or Facebook insights."
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" pill onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="metric-form" pill isLoading={saving}>
            {metric ? 'Save Changes' : 'Save Metrics'}
          </Button>
        </>
      }
    >
      <form id="metric-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label="Campaign Name *"
              placeholder="e.g. Weekend Pastry Reel"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              error={error ?? undefined}
            />
          </div>
          <Select
            label="Platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            options={PLATFORM_OPTIONS}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Date"
            type="date"
            value={recordedDate}
            onChange={(e) => setRecordedDate(e.target.value)}
          />
          <Input
            label="Impressions"
            type="number"
            min={0}
            value={impressions}
            onChange={(e) => setImpressions(e.target.value)}
          />
          <Input
            label="Reach"
            type="number"
            min={0}
            value={reach}
            onChange={(e) => setReach(e.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Likes"
            type="number"
            min={0}
            value={likes}
            onChange={(e) => setLikes(e.target.value)}
          />
          <Input
            label="Comments"
            type="number"
            min={0}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />
          <Input
            label="Shares"
            type="number"
            min={0}
            value={shares}
            onChange={(e) => setShares(e.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <Input
            label="Enquiries"
            type="number"
            min={0}
            value={enquiries}
            onChange={(e) => setEnquiries(e.target.value)}
          />
          <Input
            label="Purchases"
            type="number"
            min={0}
            value={purchases}
            onChange={(e) => setPurchases(e.target.value)}
          />
          <Input
            label="Spend (₹)"
            type="number"
            min={0}
            step="1"
            value={spend}
            onChange={(e) => setSpend(e.target.value)}
          />
          <Input
            label="Revenue (₹)"
            type="number"
            min={0}
            step="1"
            value={revenue}
            onChange={(e) => setRevenue(e.target.value)}
          />
        </div>

        <Textarea
          label="Notes (optional)"
          rows={2}
          placeholder="What creative, offer, or time slot was tested?"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>
    </Modal>
  );
}
