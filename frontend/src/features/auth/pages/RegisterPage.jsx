import { useState } from 'react';
import { Check, Circle, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../context/AuthContext';
import AuthLayout from '../../../layouts/AuthLayout';
import PasswordField from '../components/PasswordField';
import {
  getPasswordRequirements,
  validateRegisterForm,
} from '../validation/authValidation';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { user, needsOnboarding, register } = useAuth();

  const [values, setValues] = useState({
    fullName: needsOnboarding && user?.fullName ? user.fullName : '',
    email: needsOnboarding && user?.email ? user.email : '',
    phoneNumber: needsOnboarding && user?.phoneNumber ? user.phoneNumber : '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordRules = getPasswordRequirements(values.password);
  const showPasswordRules = values.password.length > 0 || Boolean(errors.password);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;

    setValues((prev) => ({ ...prev, [name]: nextValue }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (formError) {
      setFormError('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const result = await register(values);
      if (result?.authenticated) {
        navigate(ROUTES.ONBOARDING_VERIFY, { replace: true });
      } else {
        navigate(ROUTES.LOGIN, {
          replace: true,
          state: {
            registeredMessage: 'Account created successfully. Please sign in to continue.',
          },
        });
      }
    } catch (error) {
      setFormError(error.message || 'Unable to create your account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-warm-white">
          Create your account
        </h2>
        <p className="mt-1.5 text-xs font-medium text-champagne">
          Step 1 of 3 — Next you will verify your email address.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
        {formError && <AlertBanner type="error" message={formError} />}

        <InputField
          id="register-full-name"
          name="fullName"
          label="Full name"
          type="text"
          value={values.fullName}
          onChange={handleChange}
          placeholder="Ananya Sharma"
          autoComplete="name"
          error={errors.fullName}
          disabled={isSubmitting}
          required
        />

        <InputField
          id="register-email"
          name="email"
          label="Email address"
          type="email"
          value={values.email}
          onChange={handleChange}
          placeholder="you@email.com"
          autoComplete="email"
          error={errors.email}
          disabled={isSubmitting}
          required
        />

        <InputField
          id="register-phone"
          name="phoneNumber"
          label="Phone number"
          type="tel"
          value={values.phoneNumber}
          onChange={handleChange}
          placeholder="+91 98765 43210"
          autoComplete="tel"
          error={errors.phoneNumber}
          disabled={isSubmitting}
          required
        />

        <div>
          <PasswordField
            id="register-password"
            name="password"
            label="Password"
            value={values.password}
            onChange={handleChange}
            autoComplete="new-password"
            error={errors.password}
            disabled={isSubmitting}
            required
          />

          {showPasswordRules && (
            <ul
              aria-label="Password requirements"
              className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]"
            >
              {passwordRules.map((rule) => (
                <li
                  key={rule.id}
                  className={`inline-flex items-center gap-1 ${
                    rule.met ? 'text-teal' : 'text-grey-pink'
                  }`}
                >
                  {rule.met ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Circle className="h-2.5 w-2.5" aria-hidden="true" />
                  )}
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <PasswordField
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={values.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          error={errors.confirmPassword}
          disabled={isSubmitting}
          required
        />

        {/* Informational privacy notice — does not request browser geolocation */}
        <div className="flex items-start gap-2 rounded-lg border border-mauve/35 bg-wine/50 px-3 py-2 text-xs leading-relaxed text-grey-pink">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" aria-hidden="true" />
          <p>
            I understand my location is shared only with contacts I choose, and I can stop at any time.
          </p>
        </div>

        {/* Required Terms & Privacy acceptance */}
        <div className="space-y-1">
          <label
            htmlFor="accept-terms"
            className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-grey-pink select-none hover:text-warm-white"
          >
            <input
              id="accept-terms"
              name="acceptedTerms"
              type="checkbox"
              checked={values.acceptedTerms}
              onChange={handleChange}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.acceptedTerms)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-mauve bg-wine text-rose accent-rose focus:ring-2 focus:ring-rose/60"
            />
            <span>
              I agree to the{' '}
              <span className="text-champagne">Terms and Conditions</span> and{' '}
              <span className="text-champagne">Privacy Policy</span>.
            </span>
          </label>

          {errors.acceptedTerms && (
            <p role="alert" className="text-xs text-muted-pink">
              {errors.acceptedTerms}
            </p>
          )}
        </div>

        <div className="pt-1">
          <Button
            type="submit"
            isLoading={isSubmitting}
            loadingText="Creating account..."
          >
            Create account
          </Button>
        </div>
      </form>

      <p className="mt-5 text-center text-xs text-grey-pink">
        Already have an account?{' '}
        <Link
          to={ROUTES.LOGIN}
          className="font-medium text-champagne transition-colors hover:text-warm-white hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

