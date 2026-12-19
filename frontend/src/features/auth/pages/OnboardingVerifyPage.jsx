import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Mail, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../context/AuthContext';
import AuthLayout from '../../../layouts/AuthLayout';
import { otpService } from '../services/otpService';
import { validateEmailOtpTarget, validateOtpCode } from '../validation/authValidation';

/**
 * Step 2 of 3 in registration: Email OTP verification.
 */
export default function OnboardingVerifyPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const email = user?.email || '';

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  function handleOtpChange(event) {
    const digitsOnly = event.target.value.replace(/\D/g, '').slice(0, 6);
    setOtpCode(digitsOnly);
    if (otpError) {
      setOtpError('');
    }
    if (statusMessage?.type === 'error') {
      setStatusMessage(null);
    }
  }

  async function handleSendOtp(isResend = false) {
    if (isSending || isVerifying) return;

    const emailError = validateEmailOtpTarget(email);
    if (emailError) {
      setStatusMessage({ type: 'error', message: emailError });
      return;
    }

    setIsSending(true);
    setStatusMessage(null);
    setOtpError('');

    try {
      const response = await otpService.sendOtp({ email });
      setOtpSent(true);
      setResendCooldown(30);
      setStatusMessage({
        type: 'success',
        message:
          response?.message ||
          `${isResend ? 'New verification code sent' : 'Verification code sent'} to ${email}.`,
      });
    } catch (error) {
      setStatusMessage({
        type: 'error',
        message: error.message || 'Unable to send verification code.',
      });
    } finally {
      setIsSending(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    if (isVerifying || isSending) return;

    const emailError = validateEmailOtpTarget(email);
    if (emailError) {
      setStatusMessage({ type: 'error', message: emailError });
      return;
    }

    const codeError = validateOtpCode(otpCode);
    if (codeError) {
      setOtpError(codeError);
      return;
    }

    setIsVerifying(true);
    setStatusMessage(null);

    try {
      const response = await otpService.verifyOtp({ email, code: otpCode });
      setIsVerified(true);
      setStatusMessage({
        type: 'success',
        message: response?.message || 'Email verified successfully.',
      });
      navigate(ROUTES.ONBOARDING_CONTACT, { replace: true });
    } catch (error) {
      setStatusMessage({
        type: 'error',
        message: error.message || 'Unable to verify code.',
      });
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-warm-white">
          Verify your email
        </h2>
        <p className="mt-1.5 text-xs font-medium text-champagne">
          Step 2 of 3 — Confirm your email address with a 6-digit code.
        </p>
        <p className="mt-1 text-xs text-grey-pink">
          Next you will add trusted emergency contacts.
        </p>
      </div>

      <div className="mt-5 space-y-4">
        {statusMessage && (
          <AlertBanner type={statusMessage.type} message={statusMessage.message} />
        )}

        {/* User email address + Send OTP */}
        <div className="space-y-3 rounded-xl border border-mauve/40 bg-wine/50 p-3.5">
          <div className="flex items-start gap-2.5">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-grey-pink">
                Email address
              </p>
              <p className="truncate text-sm font-medium text-warm-white">
                {email || 'Not provided'}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => handleSendOtp(false)}
            isLoading={isSending}
            loadingText="Sending OTP..."
            disabled={isVerifying || isVerified}
          >
            {otpSent ? 'OTP sent' : 'Send OTP'}
          </Button>
        </div>

        {/* 6-digit OTP entry & verify form */}
        <form onSubmit={handleVerifyOtp} noValidate className="space-y-3.5">
          <InputField
            id="verify-otp-code"
            name="otpCode"
            label="6-digit OTP"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otpCode}
            onChange={handleOtpChange}
            placeholder="123456"
            autoComplete="one-time-code"
            error={otpError}
            disabled={isVerifying || isVerified}
            required
          />

          <div className="flex items-center justify-between text-xs">
            <span className="text-grey-pink">
              {otpSent ? 'Code sent to your email.' : 'Enter the 6-digit code once received.'}
            </span>

            <button
              type="button"
              onClick={() => handleSendOtp(true)}
              disabled={isSending || isVerifying || resendCooldown > 0 || isVerified}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-champagne transition-colors hover:text-warm-white hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
              </span>
            </button>
          </div>

          <Button
            type="submit"
            isLoading={isVerifying}
            loadingText="Verifying OTP..."
            disabled={isSending || isVerified}
          >
            Verify OTP
          </Button>
        </form>

        {/* Secondary navigation between steps */}
        <div className="space-y-2 border-t border-mauve/35 pt-3 text-center">
          <button
            type="button"
            onClick={() => navigate(ROUTES.ONBOARDING_CONTACT)}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 py-1 text-xs font-medium text-grey-pink transition-colors hover:text-champagne hover:underline"
          >
            <span>Continue to Step 3 (Verify later)</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.REGISTER}
            className="inline-flex items-center gap-1.5 text-xs text-grey-pink transition-colors hover:text-champagne hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Step 1 (Account details)</span>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
