/**
 * In-memory mock adapter for trusted emergency contacts (UI development only).
 * Keyed by user email/id so demo users and newly registered users stay separate.
 */

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

const contactsByUser = {
  'demo@sheild.ai': [
    {
      id: 'contact-demo-1',
      name: 'Priya Nair',
      relationship: 'Sister',
      phoneNumber: '+91 98111 22334',
      email: 'priya.nair@example.com',
      isPrimary: true,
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
      relationship: payload.relationship,
      phoneNumber: payload.phoneNumber.trim(),
      email: payload.email?.trim() || '',
      isPrimary: existing.length === 0 ? true : Boolean(payload.isPrimary),
    };

    // Keep only one primary contact if the new contact is marked primary.
    const updated = newContact.isPrimary
      ? existing.map((item) => ({ ...item, isPrimary: false }))
      : [...existing];

    contactsByUser[key] = [...updated, newContact];
    return newContact;
  },

  async removeContact(userKey, contactId) {
    await delay(200);
    const key = getKey(userKey);
    const existing = contactsByUser[key] || [];
    const filtered = existing.filter((item) => item.id !== contactId);

    // Promote the first remaining contact to primary if needed.
    if (filtered.length > 0 && !filtered.some((item) => item.isPrimary)) {
      filtered[0] = { ...filtered[0], isPrimary: true };
    }

    contactsByUser[key] = filtered;
    return { removedId: contactId };
  },
};

