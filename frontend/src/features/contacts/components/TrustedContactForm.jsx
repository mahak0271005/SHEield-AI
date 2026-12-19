import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import {
  RELATIONSHIP_OPTIONS,
  validateContactForm,
} from '../validation/contactValidation';

const INITIAL_VALUES = {
  name: '',
  relationship: '',
  phoneNumber: '',
  email: '',
  isPrimary: true,
};

/**
 * Reusable form for adding a trusted emergency contact.
 * Used during Step 2 onboarding and on the Contacts management page.
 */
export default function TrustedContactForm({
  onAddContact,
  submitLabel = 'Add contact',
  minimal = false,
}) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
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

    const validationErrors = validateContactForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      await onAddContact(values);
      setValues({ ...INITIAL_VALUES, isPrimary: false });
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

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="contact-relationship"
            className="block text-xs font-medium tracking-wide text-warm-white/90"
          >
            Relationship
            <span className="ml-1 text-champagne" aria-hidden="true">*</span>
          </label>
          <select
            id="contact-relationship"
            name="relationship"
            value={values.relationship}
            onChange={handleChange}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.relationship)}
            className={`w-full rounded-lg border bg-wine/75 px-3.5 py-2.5 text-sm text-warm-white transition-colors focus:outline-none focus:ring-2 focus:ring-rose/60 disabled:cursor-not-allowed disabled:opacity-60 ${
              errors.relationship
                ? 'border-muted-pink'
                : 'border-mauve/55 hover:border-mauve focus:border-rose'
            }`}
          >
            <option value="" className="bg-plum text-grey-pink">
              Select relationship
            </option>
            {RELATIONSHIP_OPTIONS.map((option) => (
              <option key={option} value={option} className="bg-plum text-warm-white">
                {option}
              </option>
            ))}
          </select>
          {errors.relationship && (
            <p role="alert" className="text-xs text-muted-pink">
              {errors.relationship}
            </p>
          )}
        </div>

        <InputField
          id="contact-phone"
          name="phoneNumber"
          label="Phone number"
          type="tel"
          value={values.phoneNumber}
          onChange={handleChange}
          placeholder="+91 98111 22334"
          error={errors.phoneNumber}
          disabled={isSubmitting}
          required
        />
      </div>

      {!minimal && (
        <>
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

          <label
            htmlFor="contact-primary"
            className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-xs text-grey-pink select-none hover:text-warm-white"
          >
            <input
              id="contact-primary"
              name="isPrimary"
              type="checkbox"
              checked={values.isPrimary}
              onChange={handleChange}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-mauve bg-wine text-rose accent-rose focus:ring-2 focus:ring-rose/60"
            />
            <span>Set as primary emergency contact</span>
          </label>
        </>
      )}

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

