/**
 * In-memory mock adapter for safety profile & dashboard summary (UI development only).
 */

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

const profilesByUser = {
  'demo@sheild.ai': {
    city: 'Bengaluru, Indiranagar',
    checkInIntervalMinutes: 30,
    alertChannels: {
      inApp: true,
      sms: true,
      email: true,
    },
    emergencyNote: 'Carry inhaler in handbag side pocket.',
    onboardingCompleted: true,
    updatedAt: '2026-12-05T09:30:00.000Z',
  },
};

function getKey(userKey) {
  return (userKey || 'default').toLowerCase();
}

export const mockProfileAdapter = {
  async getProfile(userKey) {
    await delay(200);
    const key = getKey(userKey);
    return (
      profilesByUser[key] || {
        city: '',
        checkInIntervalMinutes: 30,
        alertChannels: {
          inApp: true,
          sms: true,
          email: false,
        },
        emergencyNote: '',
        onboardingCompleted: false,
        updatedAt: null,
      }
    );
  },

  async saveProfile(userKey, payload) {
    await delay(400);
    const key = getKey(userKey);
    const saved = {
      city: payload.city.trim(),
      checkInIntervalMinutes: Number(payload.checkInIntervalMinutes) || 30,
      alertChannels: {
        inApp: Boolean(payload.alertChannels?.inApp),
        sms: Boolean(payload.alertChannels?.sms),
        email: Boolean(payload.alertChannels?.email),
      },
      emergencyNote: payload.emergencyNote?.trim() || '',
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };
    profilesByUser[key] = saved;
    return saved;
  },
};

