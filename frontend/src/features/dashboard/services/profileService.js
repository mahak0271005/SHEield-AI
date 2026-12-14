import api, { extractApiErrorMessage } from '../../../services/api';
import { mockProfileAdapter } from '../../../services/mock/mockProfileAdapter';

const useMockAuth = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

/**
 * Safety Profile service layer.
 * Manages user safety preferences configured in Step 3 and viewed on the Dashboard.
 */
export const profileService = {
  async getProfile(userKey) {
    if (useMockAuth) {
      return mockProfileAdapter.getProfile(userKey);
    }

    try {
      const response = await api.get('/users/profile');
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to load safety profile.'));
    }
  },

  async saveProfile(userKey, payload) {
    if (useMockAuth) {
      return mockProfileAdapter.saveProfile(userKey, payload);
    }

    try {
      const response = await api.put('/users/profile', {
        city: payload.city.trim(),
        checkInIntervalMinutes: Number(payload.checkInIntervalMinutes),
        alertChannels: payload.alertChannels,
        emergencyNote: payload.emergencyNote?.trim() || '',
      });
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to save safety profile.'));
    }
  },
};

