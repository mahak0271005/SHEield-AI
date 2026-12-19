import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../context/AuthContext';
import AuthLayout from '../../../layouts/AuthLayout';
import TrustedContactForm from '../components/TrustedContactForm';
import TrustedContactList from '../components/TrustedContactList';
import { contactService } from '../services/contactService';

/**
 * Step 3 of 3 in registration: Add trusted emergency contacts (or skip for now).
 */
export default function OnboardingContactPage() {
  const navigate = useNavigate();
  const { user, completeOnboarding } = useAuth();
  const userKey = user?.email || user?.id;

  const [contacts, setContacts] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadContacts() {
      try {
        const list = await contactService.listContacts(userKey);
        if (isMounted) {
          setContacts(list);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      }
    }

    loadContacts();
    return () => {
      isMounted = false;
    };
  }, [userKey]);

  async function handleAddContact(values) {
    setError('');
    setNotice('');
    const created = await contactService.addContact(userKey, values);
    const updatedList = await contactService.listContacts(userKey);
    setContacts(updatedList);
    setNotice(`${created.name} added as a trusted contact.`);
  }

  async function handleRemoveContact(contactId) {
    setError('');
    setNotice('');
    try {
      await contactService.removeContact(userKey, contactId);
      const updatedList = await contactService.listContacts(userKey);
      setContacts(updatedList);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleCompleteRegistration() {
    if (contacts.length === 0) {
      setError('Add at least one trusted contact, or select "Skip for now" to add contacts later.');
      return;
    }
    completeOnboarding();
    navigate(ROUTES.DASHBOARD, { replace: true });
  }

  function handleSkipForNow() {
    completeOnboarding();
    navigate(ROUTES.DASHBOARD, { replace: true });
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-warm-white">
          Trusted contacts
        </h2>
        <p className="mt-1.5 text-xs font-medium text-champagne">
          Step 3 of 3 — Add people who should receive alerts when you need help.
        </p>
        <p className="mt-1 text-xs text-grey-pink">
          Only people you choose receive alerts during a Safe Journey or SOS.
        </p>
      </div>

      <div className="mt-4 space-y-4">
        {error && <AlertBanner type="error" message={error} />}
        {!error && notice && <AlertBanner type="success" message={notice} />}

        <TrustedContactList
          contacts={contacts}
          onRemove={handleRemoveContact}
          compact
        />

        <div className="border-t border-mauve/35 pt-4">
          <TrustedContactForm
            onAddContact={handleAddContact}
            submitLabel={contacts.length > 0 ? 'Add another contact' : 'Add trusted contact'}
            minimal
          />
        </div>

        <div className="space-y-2 pt-2">
          <Button type="button" onClick={handleCompleteRegistration}>
            <span>Complete registration</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          <button
            type="button"
            onClick={handleSkipForNow}
            className="w-full cursor-pointer py-1 text-center text-xs text-grey-pink transition-colors hover:text-champagne hover:underline"
          >
            Skip for now
          </button>
        </div>

        <div className="text-center">
          <Link
            to={ROUTES.ONBOARDING_VERIFY}
            className="inline-flex items-center gap-1.5 text-xs text-grey-pink transition-colors hover:text-champagne hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Step 2 (Verification)</span>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
