import api, { extractApiErrorMessage } from '../../../services/api';
import { mockAuthAdapter } from '../../../services/mock/mockAuthAdapter';

const useMockAuth = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

/**
 * Authentication service layer.
 * Keeps all HTTP and mock calls out of UI components so the Spring Boot
 * backend can be connected via environment configuration without changing pages.
 */
export const authService = {
  async login(credentials) {
    if (useMockAuth) {
      return mockAuthAdapter.login(credentials);
    }

    try {
      const response = await api.post('/auth/login', {
        email: credentials.email.trim(),
        password: credentials.password,
        rememberMe: Boolean(credentials.rememberMe),
      });
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to sign in.'));
    }
  },

  async register(payload) {
    if (useMockAuth) {
      return mockAuthAdapter.register(payload);
    }

    try {
      const response = await api.post('/auth/register', {
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        phoneNumber: payload.phoneNumber.trim(),
        password: payload.password,
        acceptedTerms: Boolean(payload.acceptedTerms),
      });
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to create account.'));
    }
  },

  async logout() {
    if (useMockAuth) {
      return mockAuthAdapter.logout();
    }

    try {
      const response = await api.post('/auth/logout');
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to sign out cleanly.'));
    }
  },

  async getCurrentUser() {
    if (useMockAuth) {
      return mockAuthAdapter.getCurrentUser();
    }

    try {
      const response = await api.get('/users/me');
      return response.data;
    } catch {
      // Unauthenticated session returns null instead of crashing app startup.
      return null;
    }
  },
};

