import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../context/AuthContext';
import AuthLayout from '../../../layouts/AuthLayout';
import { contactService } from '../../contacts/services/contactService';
import SafetyProfileForm from '../components/SafetyProfileForm';
import { profileService } from '../services/profileService';

/**
 * Step 3 of 3 in onboarding: Confirm account profile details (name, phone) and open the User Dashboard.
 */
export default function OnboardingProfilePage() {
  const navigate = useNavigate();
  const { user, completeOnboarding, updateUser } = useAuth();
  const userKey = user?.email || user?.id;

  const [initialProfile, setInitialProfile] = useState(null);
  const [contactCount, setContactCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadOnboardingContext() {
      const [profile, contacts] = await Promise.all([
        profileService.getProfile(userKey, user),
        contactService.listContacts(userKey),
      ]);

      if (isMounted) {
        setInitialProfile(profile);
        setContactCount(contacts.length);
      }
    }

    loadOnboardingContext();
    return () => {
      isMounted = false;
    };
  }, [userKey, user]);

  async function handleSaveProfile(values) {
    const saved = await profileService.saveProfile(userKey, values, user);
    updateUser(saved);
    completeOnboarding();
    navigate(ROUTES.DASHBOARD, { replace: true });
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-warm-white">
          Confirm your profile
        </h2>
        <p className="mt-1.5 text-xs font-medium text-champagne">
          Step 3 of 3 — Review your account details and open your dashboard.
        </p>
      </div>

      {/* Compact Step 1 & Step 2 readiness summary */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-mauve/40 bg-wine/55 px-3.5 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 text-warm-white">
          <CheckCircle2 className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
          {user?.name || user?.email}
        </span>
        <span className="text-champagne">
          {contactCount} trusted {contactCount === 1 ? 'contact' : 'contacts'}
        </span>
      </div>

      <div className="mt-4">
        <SafetyProfileForm
          initialValues={initialProfile}
          onSave={handleSaveProfile}
          submitLabel="Complete setup & open Dashboard"
          loadingText="Opening dashboard..."
        />
      </div>

      <div className="mt-4 text-center">
        <Link
          to={ROUTES.ONBOARDING_CONTACT}
          className="inline-flex items-center gap-1.5 text-xs text-grey-pink transition-colors hover:text-champagne hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Step 2 (Trusted contacts)</span>
        </Link>
      </div>
    </AuthLayout>
  );
}
