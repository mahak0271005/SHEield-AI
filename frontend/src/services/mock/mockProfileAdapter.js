/**
 * In-memory mock adapter for user profile management (UI development only).
 * Aligned with the Stage 1 users table (id, name, phone, email).
 */

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

const profilesByUser = {
  'demo@sheild.ai': {
    id: 'demo-user-1',
    name: 'Ananya Sharma',
    phone: '+91 98765 43210',
    email: 'demo@sheild.ai',
  },
};

function getKey(userKey) {
  return (userKey || 'default').toLowerCase();
}

export const mockProfileAdapter = {
  async getProfile(userKey, fallbackUser = null) {
    await delay(200);
    const key = getKey(userKey);
    if (profilesByUser[key]) {
      return profilesByUser[key];
    }

    return {
      id: fallbackUser?.id || null,
      name: fallbackUser?.name || '',
      phone: fallbackUser?.phone || '',
      email: fallbackUser?.email || '',
    };
  },

  async saveProfile(userKey, payload, fallbackUser = null) {
    await delay(400);
    const key = getKey(userKey);
    const existing = profilesByUser[key] || {};

    const saved = {
      id: existing.id || fallbackUser?.id || null,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      email: existing.email || fallbackUser?.email || '',
    };

    profilesByUser[key] = saved;
    return saved;
  },
};
