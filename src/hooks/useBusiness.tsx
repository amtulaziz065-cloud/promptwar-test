import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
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
  const { user, configured } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshBusiness = useCallback(async () => {
    if (!user || !configured) {
      setBusiness(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyBusiness(user.id);
      setBusiness(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load business profile.');
    } finally {
      setLoading(false);
    }
  }, [user, configured]);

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
