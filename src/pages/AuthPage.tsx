import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { BrandLogo } from '@/components/layout';
import { Alert, Button, Input } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/errors';
import { isValidEmail } from '@/lib/validators';
import { signInWithEmail, signUpWithEmail } from '@/services/authService';

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [errors, setErrors] = useState<{ fullName?: string; email?: string; password?: string }>({});

  const navigate = useNavigate();
  const location = useLocation();
  const { user, configured } = useAuth();
  const { toast } = useToast();

  const redirectParam = searchParams.get('redirect');
  const safeRedirectParam =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : null;
  const redirectTo =
    (location.state as { from?: string } | null)?.from || safeRedirectParam || '/app/dashboard';

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const toggleMode = (next: 'login' | 'register') => {
    setMode(next);
    setErrors({});
    setConfirmationSent(false);
    setSearchParams(next === 'register' ? { mode: 'register' } : {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};

    if (mode === 'register' && fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your name (at least 2 characters).';
    }
    if (!isValidEmail(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (!configured) {
      toast({
        variant: 'error',
        title: 'Supabase not configured',
        description:
          'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local or your Vercel Environment Variables.',
      });
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await signUpWithEmail({ email, password, fullName });
        if (res.session) {
          toast({
            variant: 'success',
            title: 'Account created',
            description: 'Welcome to MarketMate AI! Let’s set up your business profile.',
          });
          navigate('/app/business', { replace: true });
        } else {
          setConfirmationSent(true);
          toast({
            variant: 'info',
            title: 'Verify your email',
            description: 'Check your inbox for the Supabase confirmation link, then log in.',
          });
        }
      } else {
        await signInWithEmail({ email, password });
        toast({
          variant: 'success',
          title: 'Welcome back',
          description: 'Signed in successfully.',
        });
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: mode === 'login' ? 'Log in failed' : 'Sign up failed',
        description: getErrorMessage(err, 'Please check your credentials and try again.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-surface-canvas px-4 py-12 bg-aurora">
      <div className="mb-6 w-full max-w-[420px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to MarketMate AI
        </Link>
      </div>

      <div className="relative w-full max-w-[420px] overflow-hidden rounded-xl border border-line bg-surface-card/95 p-7 shadow-modal backdrop-blur-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/60 to-transparent"
        />

        <div className="flex flex-col items-center text-center">
          <BrandLogo className="mb-5" />
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
            {mode === 'login' ? 'Log in' : 'Create your account'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            {mode === 'login'
              ? 'Sign in to manage your products, AI campaigns, offers, and analytics.'
              : 'Set up your Indian small business workspace in under a minute.'}
          </p>
        </div>

        {!configured && (
          <Alert variant="warning" title="Supabase setup required" className="mt-5">
            Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code>.env.local</code> (or Vercel Environment Variables) to enable real authentication.
          </Alert>
        )}

        {confirmationSent && (
          <Alert variant="success" title="Check your email" className="mt-5">
            We sent a verification link to <strong>{email}</strong>. Click it, then log in below.
          </Alert>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {mode === 'register' && (
            <Input
              pill
              label="Full name"
              placeholder="e.g. Ayesha Khan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={errors.fullName}
              leftIcon={<User className="h-4 w-4" />}
              autoComplete="name"
            />
          )}

          <Input
            pill
            type="email"
            label="Email address"
            placeholder="you@yourbusiness.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            leftIcon={<Mail className="h-4 w-4" />}
            autoComplete="email"
          />

          <Input
            pill
            type={showPassword ? 'text' : 'password'}
            label="Password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            leftIcon={<Lock className="h-4 w-4" />}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-full p-1 text-ink-muted hover:text-ink-primary"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <Button type="submit" pill size="lg" isLoading={submitting} className="mt-2 w-full">
            {mode === 'login' ? 'Log in' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-secondary">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => toggleMode(mode === 'login' ? 'register' : 'login')}
            className="font-semibold text-brand-400 hover:underline"
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  );
}
