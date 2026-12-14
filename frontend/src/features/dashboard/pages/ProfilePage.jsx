import { useEffect, useState } from 'react';
import AlertBanner from '../../../components/ui/AlertBanner';
import { useAuth } from '../../../context/AuthContext';
import SafetyProfileForm from '../components/SafetyProfileForm';
import { profileService } from '../services/profileService';

/**
 * Safety Profile settings page accessible from the Dashboard navigation.
 */
export default function ProfilePage() {
  const { user } = useAuth();
  const userKey = user?.email || user?.id;

  const [initialProfile, setInitialProfile] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      try {
        const profile = await profileService.getProfile(userKey);
        if (isMounted) {
          setInitialProfile(profile);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [userKey]);

  async function handleSave(values) {
    setError('');
    setNotice('');
    const saved = await profileService.saveProfile(userKey, values);
    setInitialProfile(saved);
    setNotice('Your safety profile preferences have been updated.');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-warm-white">
          Safety Profile
        </h1>
        <p className="mt-1 text-sm text-grey-pink">
          Update your default area, check-in interval, and emergency alert preferences.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {!error && notice && <AlertBanner type="success" message={notice} />}

      <section className="rounded-2xl border border-mauve/40 bg-plum/90 p-6">
        <div className="mb-5 border-b border-mauve/35 pb-4 text-xs text-grey-pink">
          Signed in as <span className="font-medium text-warm-white">{user?.fullName}</span> ({user?.email})
        </div>

        <SafetyProfileForm
          initialValues={initialProfile}
          onSave={handleSave}
          submitLabel="Update safety profile"
        />
      </section>
    </div>
  );
}

