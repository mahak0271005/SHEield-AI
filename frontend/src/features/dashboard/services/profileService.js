import api, { extractApiErrorMessage, unwrapApiData } from '../../../services/api';
import { mockProfileAdapter } from '../../../services/mock/mockProfileAdapter';

const useMockAuth = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

/**
 * User Profile service layer aligned with Stage 1 /api/users/me (name, phone, email).
 */
export const profileService = {
  async getProfile(userKey, fallbackUser = null) {
    if (useMockAuth) {
      return mockProfileAdapter.getProfile(userKey, fallbackUser);
    }

    try {
      const response = await api.get('/users/me');
      return unwrapApiData(response);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to load user profile.'));
    }
  },

  async saveProfile(userKey, payload, fallbackUser = null) {
    if (useMockAuth) {
      return mockProfileAdapter.saveProfile(userKey, payload, fallbackUser);
    }

    try {
      const response = await api.put('/users/me', {
        name: payload.name.trim(),
        phone: payload.phone.trim(),
      });
      return unwrapApiData(response);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to update user profile.'));
    }
  },
};
