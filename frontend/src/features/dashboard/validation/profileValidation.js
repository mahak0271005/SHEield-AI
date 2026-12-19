const PHONE_REGEX = /^\+?[\d\s()-]{8,20}$/;

/**
 * Validates user profile fields aligned with the Stage 1 users schema (name, phone).
 */
export function validateSafetyProfile(values) {
  const errors = {};

  if (!values.name?.trim()) {
    errors.name = 'Full name is required.';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  } else if (values.name.trim().length > 100) {
    errors.name = 'Full name must be 100 characters or fewer.';
  }

  if (!values.phone?.trim()) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(values.phone.trim())) {
    errors.phone = 'Please enter a valid phone number (8–20 characters).';
  }

  return errors;
}
