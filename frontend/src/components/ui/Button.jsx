import { Loader2 } from 'lucide-react';

/**
 * Reusable action button with loading state and consistent brand variants.
 */
export default function Button({
  type = 'button',
  variant = 'primary',
  isLoading = false,
  loadingText,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const baseStyles =
    'inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-rose/70 focus:ring-offset-2 focus:ring-offset-plum disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer';

  const variants = {
    primary: 'bg-rose text-warm-white hover:bg-muted-pink active:bg-rose',
    secondary:
      'border border-mauve/60 bg-wine/70 text-warm-white hover:border-champagne/60 hover:bg-wine',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      <span>{isLoading && loadingText ? loadingText : children}</span>
    </button>
  );
}

