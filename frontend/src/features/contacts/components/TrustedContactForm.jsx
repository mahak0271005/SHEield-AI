import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import { validateContactForm } from '../validation/contactValidation';

const INITIAL_VALUES = {
  name: '',
  phone: '',
  email: '',
};

/**
 * Reusable form for adding a trusted emergency contact (name, phone, optional email).
 * Used during Step 2 onboarding and on the Contacts management page.
 */
export default function TrustedContactForm({ onAddContact, submitLabel = 'Add contact' }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

    const validationErrors = validateContactForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      await onAddContact(values);
      setValues(INITIAL_VALUES);
    } catch (error) {
      setFormError(error.message || 'Unable to add trusted contact.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      {formError && <AlertBanner type="error" message={formError} />}

      <InputField
        id="contact-name"
        name="name"
        label="Contact full name"
        type="text"
        value={values.name}
        onChange={handleChange}
        placeholder="Priya Nair"
        error={errors.name}
        disabled={isSubmitting}
        required
      />

      <InputField
        id="contact-phone"
        name="phone"
        label="Phone number"
        type="tel"
        value={values.phone}
        onChange={handleChange}
        placeholder="+91 98111 22334"
        error={errors.phone}
        disabled={isSubmitting}
        required
      />

      <InputField
        id="contact-email"
        name="email"
        label="Email address (optional)"
        type="email"
        value={values.email}
        onChange={handleChange}
        placeholder="priya@example.com"
        error={errors.email}
        disabled={isSubmitting}
      />

      <Button
        type="submit"
        variant="secondary"
        isLoading={isSubmitting}
        loadingText="Saving contact..."
      >
        <UserPlus className="h-4 w-4 text-champagne" aria-hidden="true" />
        <span>{submitLabel}</span>
      </Button>
    </form>
  );
}
