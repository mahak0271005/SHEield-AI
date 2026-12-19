import { Navigate, Route, Routes } from 'react-router-dom';
import FeaturePlaceholder from '../components/common/FeaturePlaceholder';
import { ROUTES } from '../constants/routes';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../features/auth/pages/LoginPage';
import OnboardingVerifyPage from '../features/auth/pages/OnboardingVerifyPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import ContactsPage from '../features/contacts/pages/ContactsPage';
import OnboardingContactPage from '../features/contacts/pages/OnboardingContactPage';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import ProfilePage from '../features/dashboard/pages/ProfilePage';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

/**
 * Redirects already-authenticated users away from public auth pages.
 * Allows returning to Step 1 (/register) while onboarding is still in progress.
 */
function PublicOnlyRoute({ children, allowDuringOnboarding = false }) {
  const { isAuthenticated, needsOnboarding, isCheckingAuth } = useAuth();

  if (isCheckingAuth) {
    return null;
  }

  if (isAuthenticated) {
    if (needsOnboarding && allowDuringOnboarding) {
      return children;
    }
    return (
      <Navigate
        to={needsOnboarding ? ROUTES.ONBOARDING_VERIFY : ROUTES.DASHBOARD}
        replace
      />
    );
  }

  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Default entry routes to Login */}
      <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.LOGIN} replace />} />

      {/* Public authentication routes */}
      <Route
        path={ROUTES.LOGIN}
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path={ROUTES.REGISTER}
        element={
          <PublicOnlyRoute allowDuringOnboarding>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        {/* Registration Step 2 (OTP verification) & Step 3 (Trusted contacts) */}
        <Route path={ROUTES.ONBOARDING_VERIFY} element={<OnboardingVerifyPage />} />
        <Route path={ROUTES.ONBOARDING_CONTACT} element={<OnboardingContactPage />} />

        {/* Main authenticated app shell */}
        <Route element={<DashboardLayout />}>
          <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
          <Route path={ROUTES.CONTACTS} element={<ContactsPage />} />
          <Route path={ROUTES.PROFILE} element={<ProfilePage />} />

          {/* Future feature placeholders */}
          <Route
            path={ROUTES.EMERGENCY}
            element={
              <FeaturePlaceholder
                title="Emergency SOS"
                description="One-tap SOS and alert monitoring will be implemented in an upcoming phase."
              />
            }
          />
          <Route
            path={ROUTES.JOURNEY}
            element={
              <FeaturePlaceholder
                title="Safe Journey"
                description="Route monitoring and check-ins will be implemented in an upcoming phase."
              />
            }
          />
          <Route
            path={ROUTES.AI_ASSISTANT}
            element={
              <FeaturePlaceholder
                title="AI Safety Assistant"
                description="Conversational safety guidance and RAG sources will be implemented in an upcoming phase."
              />
            }
          />
          <Route
            path={ROUTES.NOTIFICATIONS}
            element={
              <FeaturePlaceholder
                title="Notifications"
                description="Alerts and notification history will be implemented in an upcoming phase."
              />
            }
          />
        </Route>
      </Route>

      {/* Fallback route */}
      <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
    </Routes>
  );
}
