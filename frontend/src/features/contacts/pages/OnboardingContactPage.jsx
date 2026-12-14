import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../context/AuthContext';
import AuthLayout from '../../../layouts/AuthLayout';
import TrustedContactForm from '../components/TrustedContactForm';
import TrustedContactList from '../components/TrustedContactList';
import { contactService } from '../services/contactService';

/**
 * Step 2 of 3 in onboarding: Add at least one trusted emergency contact.
 */
export default function OnboardingContactPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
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

  function handleContinue() {
    if (contacts.length === 0) {
      setError('Add at least one trusted contact, or select "Skip for now" to add one later.');
      return;
    }
    navigate(ROUTES.ONBOARDING_PROFILE);
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-warm-white">
          Add a trusted contact
        </h2>
        <p className="mt-1.5 text-xs font-medium text-champagne">
          Step 2 of 3 — Next you will configure your safety profile.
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
          />
        </div>

        <div className="space-y-2 pt-2">
          <Button type="button" onClick={handleContinue}>
            <span>Continue to Step 3</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          <button
            type="button"
            onClick={() => navigate(ROUTES.ONBOARDING_PROFILE)}
            className="w-full cursor-pointer py-1 text-center text-xs text-grey-pink transition-colors hover:text-champagne hover:underline"
          >
            Skip for now
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}

