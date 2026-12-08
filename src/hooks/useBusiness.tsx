import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { getErrorMessage } from '@/lib/errors';
import { fetchMyBusiness } from '@/services/businessService';
import type { Business } from '@/types/database';

interface BusinessContextValue {
  business: Business | null;
  loading: boolean;
  error: string | null;
  refreshBusiness: () => Promise<void>;
  setBusiness: (business: Business | null) => void;
}

const BusinessContext = createContext<BusinessContextValue | undefined>(undefined);

export function BusinessProvider({ children }: { children: React.ReactNode }) {
  const { user, session, loading: authLoading, configured } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshBusiness = useCallback(async () => {
    if (authLoading) return;
    if (!user || !session || !configured) {
      setBusiness(null);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyBusiness(user.id);
      setBusiness(data);
    } catch (err) {
      console.error('Business profile fetch error:', err);
      setError(getErrorMessage(err, 'Unable to load business profile.'));
    } finally {
      setLoading(false);
    }
  }, [user, session, authLoading, configured]);

  useEffect(() => {
    refreshBusiness();
  }, [refreshBusiness]);

  return (
    <BusinessContext.Provider value={{ business, loading, error, refreshBusiness, setBusiness }}>
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness(): BusinessContextValue {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error('useBusiness must be used within a BusinessProvider');
  return ctx;
}
