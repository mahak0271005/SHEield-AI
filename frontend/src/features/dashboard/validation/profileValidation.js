export const CHECK_IN_OPTIONS = [
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
  { value: 60, label: 'Every 60 minutes' },
];

/**
 * Validates safety profile setup fields (Step 3 of onboarding and Profile settings).
 */
export function validateSafetyProfile(values) {
  const errors = {};

  if (!values.city.trim()) {
    errors.city = 'Please enter your primary city or area.';
  } else if (values.city.trim().length < 2) {
    errors.city = 'City or area must be at least 2 characters.';
  }

  const hasChannel =
    values.alertChannels?.inApp ||
    values.alertChannels?.sms ||
    values.alertChannels?.email;

  if (!hasChannel) {
    errors.alertChannels = 'Select at least one emergency alert channel.';
  }

  if (values.emergencyNote && values.emergencyNote.length > 250) {
    errors.emergencyNote = 'Emergency note must be 250 characters or fewer.';
  }

  return errors;
}

