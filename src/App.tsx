import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/hooks/useAuth';
import { BusinessProvider } from '@/hooks/useBusiness';
import { ThemeProvider } from '@/hooks/useTheme';
import { ToastProvider } from '@/hooks/useToast';
import { AppShell, ProtectedRoute } from '@/components/layout';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { AuthPage } from '@/pages/AuthPage';
import { AutopilotPage } from '@/pages/AutopilotPage';
import { BusinessProfilePage } from '@/pages/BusinessProfilePage';
import { CustomerFinderPage } from '@/pages/CustomerFinderPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { LandingPage } from '@/pages/LandingPage';
import { MarketingDoctorPage } from '@/pages/MarketingDoctorPage';
import { PhotoMarketingPage } from '@/pages/PhotoMarketingPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SmartOffersPage } from '@/pages/SmartOffersPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BusinessProvider>
            <BrowserRouter>
              <ScrollToTop />
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/login" element={<AuthPage />} />
                <Route path="/register" element={<Navigate to="/auth?mode=register" replace />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/app" element={<AppShell />}>
                    <Route index element={<Navigate to="/app/dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="business" element={<BusinessProfilePage />} />
                    <Route path="products" element={<ProductsPage />} />
                    <Route path="photo-ai" element={<PhotoMarketingPage />} />
                    <Route path="autopilot" element={<AutopilotPage />} />
                    <Route path="customers" element={<CustomerFinderPage />} />
                    <Route path="offers" element={<SmartOffersPage />} />
                    <Route path="analytics" element={<AnalyticsPage />} />
                    <Route path="doctor" element={<MarketingDoctorPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </BusinessProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
