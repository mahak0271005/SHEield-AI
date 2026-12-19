import { useEffect, useState } from 'react';
import AlertBanner from '../../../components/ui/AlertBanner';
import { useAuth } from '../../../context/AuthContext';
import SafetyProfileForm from '../components/SafetyProfileForm';
import { profileService } from '../services/profileService';

/**
 * User Profile settings page accessible from the Dashboard navigation.
 */
export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const userKey = user?.email || user?.id;

  const [initialProfile, setInitialProfile] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      try {
        const profile = await profileService.getProfile(userKey, user);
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
  }, [userKey, user]);

  async function handleSave(values) {
    setError('');
    setNotice('');
    const saved = await profileService.saveProfile(userKey, values, user);
    setInitialProfile(saved);
    updateUser(saved);
    setNotice('Your profile details have been updated.');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-warm-white">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-grey-pink">
          Update your display name and phone number used for account identification and alerts.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {!error && notice && <AlertBanner type="success" message={notice} />}

      <section className="rounded-2xl border border-mauve/40 bg-plum/90 p-6">
        <div className="mb-5 border-b border-mauve/35 pb-4 text-xs text-grey-pink">
          Signed in as <span className="font-medium text-warm-white">{user?.name}</span> ({user?.email})
        </div>

        <SafetyProfileForm
          initialValues={initialProfile}
          onSave={handleSave}
          submitLabel="Update profile"
        />
      </section>
    </div>
  );
}
