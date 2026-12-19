import api, { extractApiErrorMessage } from '../../../services/api';

const useMockAuth = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

/**
 * Email OTP Verification service layer (Step 2 of registration).
 *
 * PENDING BACKEND INTEGRATION:
 * Required backend endpoints (not yet implemented in backend):
 * - POST /api/auth/otp/send   { email }
 * - POST /api/auth/otp/verify { email, code }
 *
 * Never fakes a successful OTP send or verification when backend support is absent.
 */
export const otpService = {
  async sendOtp({ email }) {
    if (useMockAuth) {
      throw new Error(
        'Email OTP delivery is not available in frontend mock mode. Connect POST /api/auth/otp/send to send verification codes.'
      );
    }

    try {
      const response = await api.post('/auth/otp/send', {
        email: email.trim(),
      });
      return response.data;
    } catch (error) {
      if (error?.response?.status === 404 || error?.response?.status === 501) {
        throw new Error(
          'Email OTP verification is not yet supported by the backend API (POST /api/auth/otp/send).'
        );
      }
      throw new Error(extractApiErrorMessage(error, 'Unable to send verification code.'));
    }
  },

  async verifyOtp({ email, code }) {
    if (useMockAuth) {
      throw new Error(
        'Email OTP verification cannot succeed without a backend service. Connect POST /api/auth/otp/verify to verify codes.'
      );
    }

    try {
      const response = await api.post('/auth/otp/verify', {
        email: email.trim(),
        code: code.trim(),
      });
      return response.data;
    } catch (error) {
      if (error?.response?.status === 404 || error?.response?.status === 501) {
        throw new Error(
          'Email OTP verification is not yet supported by the backend API (POST /api/auth/otp/verify).'
        );
      }
      throw new Error(extractApiErrorMessage(error, 'Unable to verify code.'));
    }
  },
};
