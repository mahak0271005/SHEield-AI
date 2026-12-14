import { useEffect, useState } from 'react';
import AlertBanner from '../../../components/ui/AlertBanner';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import {
  CHECK_IN_OPTIONS,
  validateSafetyProfile,
} from '../validation/profileValidation';

const DEFAULT_PROFILE = {
  city: '',
  checkInIntervalMinutes: 30,
  alertChannels: {
    inApp: true,
    sms: true,
    email: false,
  },
  emergencyNote: '',
};

/**
 * Reusable form for configuring safety preferences.
 * Used in Step 3 onboarding and on the Profile settings page.
 */
export default function SafetyProfileForm({
  initialValues,
  onSave,
  submitLabel = 'Save safety profile',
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
        alertChannels: {
          ...DEFAULT_PROFILE.alertChannels,
          ...initialValues.alertChannels,
        },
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

  function handleChannelToggle(channelKey) {
    setValues((prev) => ({
      ...prev,
      alertChannels: {
        ...prev.alertChannels,
        [channelKey]: !prev.alertChannels[channelKey],
      },
    }));

    if (errors.alertChannels) {
      setErrors((prev) => ({ ...prev, alertChannels: '' }));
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
      setFormError(error.message || 'Unable to save safety profile.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <AlertBanner type="error" message={formError} />}

      <InputField
        id="profile-city"
        name="city"
        label="Primary city or neighbourhood"
        type="text"
        value={values.city}
        onChange={handleChange}
        placeholder="Bengaluru, Koramangala"
        error={errors.city}
        disabled={isSubmitting}
        required
      />

      <div className="space-y-1.5">
        <label
          htmlFor="profile-checkin"
          className="block text-xs font-medium tracking-wide text-warm-white/90"
        >
          Default journey check-in interval
        </label>
        <select
          id="profile-checkin"
          name="checkInIntervalMinutes"
          value={values.checkInIntervalMinutes}
          onChange={handleChange}
          disabled={isSubmitting}
          className="w-full rounded-lg border border-mauve/55 bg-wine/75 px-3.5 py-2.5 text-sm text-warm-white transition-colors hover:border-mauve focus:border-rose focus:outline-none focus:ring-2 focus:ring-rose/60 disabled:opacity-60"
        >
          {CHECK_IN_OPTIONS.map((option) => (
            <option key={option.value} value={option.value} className="bg-plum text-warm-white">
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className="block text-xs font-medium tracking-wide text-warm-white/90">
          Preferred emergency alert channels
        </legend>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { key: 'inApp', label: 'In-app' },
            { key: 'sms', label: 'SMS' },
            { key: 'email', label: 'Email' },
          ].map((channel) => (
            <label
              key={channel.key}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-mauve/45 bg-wine/55 px-3 py-2 text-xs text-warm-white transition-colors hover:border-mauve select-none"
            >
              <input
                type="checkbox"
                checked={Boolean(values.alertChannels?.[channel.key])}
                onChange={() => handleChannelToggle(channel.key)}
                disabled={isSubmitting}
                className="h-4 w-4 rounded border-mauve bg-wine text-rose accent-rose focus:ring-2 focus:ring-rose/60"
              />
              <span>{channel.label}</span>
            </label>
          ))}
        </div>

        {errors.alertChannels && (
          <p role="alert" className="text-xs text-muted-pink">
            {errors.alertChannels}
          </p>
        )}
      </fieldset>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="profile-note"
            className="block text-xs font-medium tracking-wide text-warm-white/90"
          >
            Emergency or medical note (optional)
          </label>
          <span className="text-[11px] text-grey-pink">
            {values.emergencyNote.length}/250
          </span>
        </div>

        <textarea
          id="profile-note"
          name="emergencyNote"
          rows={2}
          value={values.emergencyNote}
          onChange={handleChange}
          placeholder="Allergies, blood group, or helpful context for responders"
          disabled={isSubmitting}
          className={`w-full rounded-lg border bg-wine/75 px-3.5 py-2.5 text-sm text-warm-white placeholder:text-grey-pink/65 transition-colors focus:outline-none focus:ring-2 focus:ring-rose/60 disabled:opacity-60 ${
            errors.emergencyNote
              ? 'border-muted-pink'
              : 'border-mauve/55 hover:border-mauve focus:border-rose'
          }`}
        />

        {errors.emergencyNote && (
          <p role="alert" className="text-xs text-muted-pink">
            {errors.emergencyNote}
          </p>
        )}
      </div>

      <div className="pt-1">
        <Button type="submit" isLoading={isSubmitting} loadingText={loadingText}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

