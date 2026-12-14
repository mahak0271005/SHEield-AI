import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../context/AuthContext';
import AuthLayout from '../../../layouts/AuthLayout';
import PasswordField from '../components/PasswordField';
import { validateLoginForm } from '../validation/authValidation';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [values, setValues] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [infoNotice, setInfoNotice] = useState(location.state?.registeredMessage || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

    const validationErrors = validateLoginForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    setInfoNotice('');

    try {
      await login(values);
      const destination = location.state?.from?.pathname || ROUTES.DASHBOARD;
      navigate(destination, { replace: true });
    } catch (error) {
      setFormError(error.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleForgotPassword() {
    setFormError('');
    setInfoNotice('Password recovery will be available once backend email reset is connected.');
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-warm-white">
          Welcome back
        </h2>
        <p className="mt-1.5 text-sm text-grey-pink">
          Sign in to continue your journey.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {formError && <AlertBanner type="error" message={formError} />}
        {!formError && infoNotice && <AlertBanner type="info" message={infoNotice} />}

        <InputField
          id="login-email"
          name="email"
          label="Email"
          type="email"
          value={values.email}
          onChange={handleChange}
          placeholder="you@email.com"
          autoComplete="email"
          error={errors.email}
          disabled={isSubmitting}
          required
        />

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          value={values.password}
          onChange={handleChange}
          autoComplete="current-password"
          error={errors.password}
          disabled={isSubmitting}
          required
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <label
            htmlFor="keep-signed-in"
            className="inline-flex cursor-pointer items-center gap-2 text-grey-pink select-none hover:text-warm-white"
          >
            <input
              id="keep-signed-in"
              name="rememberMe"
              type="checkbox"
              checked={values.rememberMe}
              onChange={handleChange}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-mauve bg-wine text-rose accent-rose focus:ring-2 focus:ring-rose/60"
            />
            <span>Keep me signed in</span>
          </label>

          <button
            type="button"
            onClick={handleForgotPassword}
            className="cursor-pointer font-medium text-champagne transition-colors hover:text-warm-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 rounded"
          >
            Forgot password?
          </button>
        </div>

        <div className="pt-1">
          <Button
            type="submit"
            isLoading={isSubmitting}
            loadingText="Signing in..."
          >
            Sign in
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-xs text-grey-pink">
        New to SHEild AI?{' '}
        <Link
          to={ROUTES.REGISTER}
          className="font-medium text-champagne transition-colors hover:text-warm-white hover:underline"
        >
          Create account
        </Link>
      </p>
    </AuthLayout>
  );
}

