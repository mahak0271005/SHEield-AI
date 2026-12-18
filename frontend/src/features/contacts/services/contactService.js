import api, { extractApiErrorMessage, unwrapApiData } from '../../../services/api';
import { mockContactsAdapter } from '../../../services/mock/mockContactsAdapter';

const useMockAuth = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

/**
 * Trusted Contacts service layer aligned with emergency_contacts DTOs (name, phone, email).
 */
export const contactService = {
  async listContacts(userKey) {
    if (useMockAuth) {
      return mockContactsAdapter.listContacts(userKey);
    }

    try {
      const response = await api.get('/contacts');
      return unwrapApiData(response) || [];
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to load trusted contacts.'));
    }
  },

  async addContact(userKey, payload) {
    if (useMockAuth) {
      return mockContactsAdapter.addContact(userKey, payload);
    }

    try {
      const response = await api.post('/contacts', {
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        email: payload.email?.trim() || null,
      });
      return unwrapApiData(response);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to add trusted contact.'));
    }
  },

  async removeContact(userKey, contactId) {
    if (useMockAuth) {
      return mockContactsAdapter.removeContact(userKey, contactId);
    }

    try {
      const response = await api.delete(`/contacts/${contactId}`);
      return unwrapApiData(response);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to remove trusted contact.'));
    }
  },
};
