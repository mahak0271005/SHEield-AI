const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s()-]{8,20}$/;

/**
 * Validates trusted contact form fields aligned with the emergency_contacts schema.
 */
export function validateContactForm(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Contact name is required.';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Please enter at least 2 characters.';
  } else if (values.name.trim().length > 100) {
    errors.name = 'Contact name must be 100 characters or fewer.';
  }

  if (!values.phone.trim()) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(values.phone.trim())) {
    errors.phone = 'Please enter a valid phone number (8–20 characters).';
  }

  if (values.email.trim()) {
    if (!EMAIL_REGEX.test(values.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    } else if (values.email.trim().length > 150) {
      errors.email = 'Email address must be 150 characters or fewer.';
    }
  }

  return errors;
}
