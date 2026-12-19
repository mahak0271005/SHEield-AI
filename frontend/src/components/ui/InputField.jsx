/**
 * Reusable form input field with label, optional right-side action (e.g., Show/Hide),
 * and accessible error feedback.
 */
export default function InputField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  autoComplete,
  error,
  rightAction,
  disabled = false,
  required = false,
  ...props
}) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-medium tracking-wide text-warm-white/90"
      >
        {label}
        {required && <span className="ml-1 text-champagne" aria-hidden="true">*</span>}
      </label>

      <div className="relative">
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          {...props}
          className={`w-full rounded-lg border bg-wine/75 px-3.5 py-2.5 text-sm text-warm-white placeholder:text-grey-pink/65 transition-colors focus:outline-none focus:ring-2 focus:ring-rose/60 disabled:cursor-not-allowed disabled:opacity-60 ${
            rightAction ? 'pr-16' : ''
          } ${
            error
              ? 'border-muted-pink focus:border-muted-pink'
              : 'border-mauve/55 hover:border-mauve focus:border-rose'
          }`}
        />

        {rightAction && (
          <div className="absolute inset-y-0 right-2 flex items-center">
            {rightAction}
          </div>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs text-muted-pink">
          {error}
        </p>
      )}
    </div>
  );
}

