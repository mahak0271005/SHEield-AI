/**
 * In-memory mock adapter for trusted emergency contacts (UI development only).
 * Keyed by user email/id and aligned with the emergency_contacts schema (id, name, phone, email).
 */

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

const contactsByUser = {
  'demo@sheild.ai': [
    {
      id: 'contact-demo-1',
      name: 'Priya Nair',
      phone: '+91 98111 22334',
      email: 'priya.nair@example.com',
    },
  ],
};

function getKey(userKey) {
  return (userKey || 'default').toLowerCase();
}

export const mockContactsAdapter = {
  async listContacts(userKey) {
    await delay(200);
    const key = getKey(userKey);
    return [...(contactsByUser[key] || [])];
  },

  async addContact(userKey, payload) {
    await delay(350);
    const key = getKey(userKey);
    const existing = contactsByUser[key] || [];

    const newContact = {
      id: `contact-${Date.now()}`,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      email: payload.email?.trim() || null,
    };

    contactsByUser[key] = [...existing, newContact];
    return newContact;
  },

  async removeContact(userKey, contactId) {
    await delay(200);
    const key = getKey(userKey);
    const existing = contactsByUser[key] || [];
    contactsByUser[key] = existing.filter((item) => item.id !== contactId);
    return { removedId: contactId };
  },
};
