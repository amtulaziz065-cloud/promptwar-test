import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/hooks/useAuth';
import { BusinessProvider } from '@/hooks/useBusiness';
import { ThemeProvider } from '@/hooks/useTheme';
import { ToastProvider } from '@/hooks/useToast';
import { AppShell, ProtectedRoute } from '@/components/layout';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { BusinessProfilePage } from '@/pages/BusinessProfilePage';
import { ProductsPage } from '@/pages/ProductsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { DashboardPreviewPage, ModuleShellPage } from '@/pages/ShellPages';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BusinessProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/app" element={<AppShell />}>
                    <Route index element={<Navigate to="/app/dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPreviewPage />} />
                    <Route path="business" element={<BusinessProfilePage />} />
                    <Route path="products" element={<ProductsPage />} />
                    <Route
                      path="photo-ai"
                      element={
                        <ModuleShellPage
                          title="Photo-to-Marketing AI"
                          description="Upload a product photo and generate captions for Instagram, Facebook, and WhatsApp in English, Hindi, Kannada, or Urdu."
                          phaseNote="Phase 3"
                        />
                      }
                    />
                    <Route
                      path="autopilot"
                      element={
                        <ModuleShellPage
                          title="Marketing Autopilot"
                          description="Generate, edit, regenerate, and track a complete 7-day marketing calendar."
                          phaseNote="Phase 3"
                        />
                      }
                    />
                    <Route
                      path="customers"
                      element={
                        <ModuleShellPage
                          title="Customer Finder"
                          description="AI-generated customer segment hypotheses with interests, concerns, best platforms, and messaging."
                          phaseNote="Phase 4"
                        />
                      }
                    />
                    <Route
                      path="offers"
                      element={
                        <ModuleShellPage
                          title="Smart Offers"
                          description="Simulate discount, BOGO, bundle, free delivery, and limited-time offers with real profit margin math."
                          phaseNote="Phase 4"
                        />
                      }
                    />
                    <Route
                      path="analytics"
                      element={
                        <ModuleShellPage
                          title="Analytics"
                          description="Enter real campaign performance metrics and analyze conversion rates, CPL, and ROAS with Recharts."
                          phaseNote="Phase 5"
                        />
                      }
                    />
                    <Route
                      path="doctor"
                      element={
                        <ModuleShellPage
                          title="Marketing Doctor"
                          description="Receive 3 prioritised AI recommendations based strictly on your recorded campaign metrics."
                          phaseNote="Phase 5"
                        />
                      }
                    />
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
