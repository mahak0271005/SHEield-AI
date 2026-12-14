import api, { extractApiErrorMessage } from '../../../services/api';
import { mockContactsAdapter } from '../../../services/mock/mockContactsAdapter';

const useMockAuth = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

/**
 * Trusted Contacts service layer.
 * Keeps HTTP calls separate from UI components for clean Spring Boot integration.
 */
export const contactService = {
  async listContacts(userKey) {
    if (useMockAuth) {
      return mockContactsAdapter.listContacts(userKey);
    }

    try {
      const response = await api.get('/contacts');
      return response.data;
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
        relationship: payload.relationship,
        phoneNumber: payload.phoneNumber.trim(),
        email: payload.email?.trim() || null,
        isPrimary: Boolean(payload.isPrimary),
      });
      return response.data;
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
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to remove trusted contact.'));
    }
  },
};

