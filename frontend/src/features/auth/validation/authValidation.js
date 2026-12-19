const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s()-]{8,18}$/;
const OTP_REGEX = /^\d{6}$/;

/**
 * Validates Login form values and returns a field-keyed error object.
 */
export function validateLoginForm(values) {
  const errors = {};

  if (!values.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return errors;
}

/**
 * Evaluates password rules individually so the Registration form can display
 * clear live feedback while keeping validation logic separate from JSX.
 */
export function getPasswordRequirements(password) {
  return [
    {
      id: 'length',
      label: 'At least 8 characters',
      met: password.length >= 8,
    },
    {
      id: 'uppercase',
      label: 'One uppercase letter',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'number',
      label: 'One number',
      met: /\d/.test(password),
    },
  ];
}

/**
 * Validates Registration form values and returns a field-keyed error object.
 */
export function validateRegisterForm(values) {
  const errors = {};

  if (!values.fullName.trim()) {
    errors.fullName = 'Full name is required.';
  } else if (values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  if (!values.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!values.phoneNumber.trim()) {
    errors.phoneNumber = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(values.phoneNumber.trim())) {
    errors.phoneNumber = 'Please enter a valid phone number (8–18 digits).';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  } else {
    const unmetRule = getPasswordRequirements(values.password).find((rule) => !rule.met);
    if (unmetRule) {
      errors.password = `Password must include: ${unmetRule.label.toLowerCase()}.`;
    }
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!values.acceptedTerms) {
    errors.acceptedTerms = 'Please accept the Terms and Conditions and Privacy Policy.';
  }

  return errors;
}

/**
 * Validates the email address for Step 2 Email OTP verification.
 */
export function validateEmailOtpTarget(email) {
  if (!email || !email.trim()) {
    return 'No email address is available from Step 1. Please go back and enter your email.';
  }

  if (!EMAIL_REGEX.test(email.trim())) {
    return 'Please provide a valid email address in Step 1.';
  }

  return '';
}

export function validateOtpCode(otp) {
  const trimmed = (otp || '').trim();
  if (!trimmed) {
    return 'Please enter the 6-digit verification code.';
  }
  if (!OTP_REGEX.test(trimmed)) {
    return 'Verification code must be exactly 6 digits.';
  }
  return '';
}

