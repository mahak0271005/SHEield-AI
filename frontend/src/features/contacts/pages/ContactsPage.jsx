import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import AlertBanner from '../../../components/ui/AlertBanner';
import { useAuth } from '../../../context/AuthContext';
import TrustedContactForm from '../components/TrustedContactForm';
import TrustedContactList from '../components/TrustedContactList';
import { contactService } from '../services/contactService';

/**
 * Trusted Contacts management page accessible from the Dashboard navigation.
 */
export default function ContactsPage() {
  const { user } = useAuth();
  const userKey = user?.email || user?.id;

  const [contacts, setContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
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
      } finally {
        if (isMounted) {
          setIsLoading(false);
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
    setNotice(`${created.name} has been added to your trusted contacts.`);
  }

  async function handleRemoveContact(contactId) {
    setError('');
    setNotice('');
    try {
      await contactService.removeContact(userKey, contactId);
      const updatedList = await contactService.listContacts(userKey);
      setContacts(updatedList);
      setNotice('Trusted contact removed.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-warm-white">
          Trusted Contacts
        </h1>
        <p className="mt-1 text-sm text-grey-pink">
          Manage the emergency contacts who receive your Safe Journey check-ins and SOS alerts.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {!error && notice && <AlertBanner type="success" message={notice} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-mauve/40 bg-plum/90 p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-warm-white">
              Your Trusted Circle
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-champagne">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {contacts.length} {contacts.length === 1 ? 'contact' : 'contacts'}
            </span>
          </div>

          {isLoading ? (
            <p className="text-sm text-grey-pink">Loading contacts...</p>
          ) : (
            <TrustedContactList contacts={contacts} onRemove={handleRemoveContact} />
          )}
        </section>

        <section className="rounded-2xl border border-mauve/40 bg-plum/90 p-6 lg:col-span-5">
          <h2 className="mb-4 font-serif text-xl font-semibold text-warm-white">
            Add New Contact
          </h2>
          <TrustedContactForm onAddContact={handleAddContact} />
        </section>
      </div>
    </div>
  );
}

