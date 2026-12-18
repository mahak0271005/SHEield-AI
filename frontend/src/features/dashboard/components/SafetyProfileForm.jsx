import { useEffect, useState } from 'react';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import { validateSafetyProfile } from '../validation/profileValidation';

const DEFAULT_PROFILE = {
  name: '',
  phone: '',
  email: '',
};

/**
 * Reusable form for reviewing/updating user profile fields (name, phone, read-only email)
 * aligned with the Stage 1 users table.
 */
export default function SafetyProfileForm({
  initialValues,
  onSave,
  submitLabel = 'Save profile',
  loadingText = 'Saving profile...',
}) {
  const [values, setValues] = useState(initialValues || DEFAULT_PROFILE);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialValues) {
      setValues({
        ...DEFAULT_PROFILE,
        ...initialValues,
      });
    }
  }, [initialValues]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));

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

    const validationErrors = validateSafetyProfile(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      await onSave(values);
    } catch (error) {
      setFormError(error.message || 'Unable to save profile.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <AlertBanner type="error" message={formError} />}

      <InputField
        id="profile-name"
        name="name"
        label="Full name"
        type="text"
        value={values.name}
        onChange={handleChange}
        placeholder="Ananya Sharma"
        error={errors.name}
        disabled={isSubmitting}
        required
      />

      <InputField
        id="profile-phone"
        name="phone"
        label="Phone number"
        type="tel"
        value={values.phone}
        onChange={handleChange}
        placeholder="+91 98765 43210"
        error={errors.phone}
        disabled={isSubmitting}
        required
      />

      <InputField
        id="profile-email"
        name="email"
        label="Account email"
        type="email"
        value={values.email || ''}
        onChange={() => {}}
        disabled
      />

      <div className="pt-1">
        <Button type="submit" isLoading={isSubmitting} loadingText={loadingText}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
