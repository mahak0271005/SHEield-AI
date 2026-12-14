const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s()-]{8,18}$/;

export const RELATIONSHIP_OPTIONS = [
  'Family',
  'Partner',
  'Close Friend',
  'Roommate',
  'Colleague',
  'Other',
];

/**
 * Validates trusted contact form fields.
 */
export function validateContactForm(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Contact name is required.';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Please enter at least 2 characters.';
  }

  if (!values.relationship) {
    errors.relationship = 'Please select a relationship.';
  }

  if (!values.phoneNumber.trim()) {
    errors.phoneNumber = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(values.phoneNumber.trim())) {
    errors.phoneNumber = 'Please enter a valid phone number (8–18 digits).';
  }

  if (values.email.trim() && !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  return errors;
}

