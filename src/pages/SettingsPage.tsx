import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  SkeletonCard,
} from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/errors';
import { updateProfile } from '@/services/authService';

export function SettingsPage() {
  const { user, profile, loading, refreshProfile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({});

  useEffect(() => {
    setFullName(profile?.full_name || (user?.user_metadata?.full_name as string) || '');
    setPhone(profile?.phone || '');
  }, [profile, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const nextErrors: typeof errors = {};
    if (fullName.trim().length > 0 && fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (phone.trim().length > 0 && phone.replace(/\D/g, '').length < 8) {
      nextErrors.phone = 'Enter a valid phone / WhatsApp number.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await updateProfile(user.id, {
        email: user.email || '',
        full_name: fullName,
        phone,
      });
      await refreshProfile();
      toast({ variant: 'success', title: 'Account settings saved' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Save failed',
        description: getErrorMessage(err, 'Unable to update profile.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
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
    } finally {
      setSigningOut(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account profile, appearance theme, and session."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card padding="lg">
          <CardHeader>
            <div>
              <CardTitle>Personal Profile</CardTitle>
              <CardDescription>Used for account ownership and WhatsApp defaults.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input
                label="Email Address"
                value={user?.email || ''}
                disabled
                hint="Email is managed by Supabase Auth."
              />
              <Input
                label="Full Name"
                placeholder="Your name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={errors.fullName}
              />
              <Input
                label="WhatsApp / Mobile Number"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={errors.phone}
              />
              <Button type="submit" pill isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card padding="lg">
            <CardHeader>
              <div>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>
                  Switch between the default Dark Obsidian theme and Warm Alabaster light mode.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button
                variant={theme === 'dark' ? 'primary' : 'secondary'}
                pill
                leftIcon={<Moon className="h-4 w-4" />}
                onClick={() => setTheme('dark')}
              >
                Dark Obsidian (Default)
              </Button>
              <Button
                variant={theme === 'light' ? 'primary' : 'secondary'}
                pill
                leftIcon={<Sun className="h-4 w-4" />}
                onClick={() => setTheme('light')}
              >
                Warm Light
              </Button>
            </CardContent>
          </Card>

          <Card padding="lg">
            <CardHeader>
              <div>
                <CardTitle>Security &amp; Session</CardTitle>
                <CardDescription>Privacy and AI API isolation status.</CardDescription>
              </div>
              <Badge variant="success">
                <ShieldCheck className="h-3 w-3" />
                Protected
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="info">
                All tables enforce PostgreSQL Row Level Security. Product photos live in a private bucket, and Gemini keys remain strictly on Supabase Edge Functions.
              </Alert>
              <Button
                variant="danger"
                pill
                isLoading={signingOut}
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={handleSignOut}
              >
                Sign out of MarketMate AI
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
