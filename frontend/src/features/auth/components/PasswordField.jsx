import { useState } from 'react';
import InputField from '../../../components/ui/InputField';

/**
 * Password input with accessible Show/Hide toggle styled to match the SHEild AI card design.
 */
export default function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  placeholder = '••••••••••••',
  autoComplete,
  error,
  disabled = false,
  required = false,
}) {
  const [showPassword, setShowPassword] = useState(false);

  const toggleButton = (
    <button
      type="button"
      onClick={() => setShowPassword((prev) => !prev)}
      disabled={disabled}
      aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
      aria-pressed={showPassword}
      className="cursor-pointer rounded px-2 py-1 text-xs font-medium text-champagne transition-colors hover:text-warm-white focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {showPassword ? 'Hide' : 'Show'}
    </button>
  );

  return (
    <InputField
      id={id}
      name={name}
      label={label}
      type={showPassword ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      placeholder={placeholder}
      autoComplete={autoComplete}
      error={error}
      rightAction={toggleButton}
      disabled={disabled}
      required={required}
    />
  );
}

