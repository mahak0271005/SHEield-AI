import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

/**
 * Displays inline status feedback (error, success, or info) inside forms.
 */
export default function AlertBanner({ type = 'info', message }) {
  if (!message) return null;

  const styles = {
    error: {
      container: 'border-muted-pink/50 bg-rose/15 text-warm-white',
      icon: AlertCircle,
      iconColor: 'text-muted-pink',
    },
    success: {
      container: 'border-teal/60 bg-teal/15 text-warm-white',
      icon: CheckCircle2,
      iconColor: 'text-teal',
    },
    info: {
      container: 'border-champagne/45 bg-champagne/10 text-warm-white',
      icon: Info,
      iconColor: 'text-champagne',
    },
  };

  const current = styles[type] || styles.info;
  const Icon = current.icon;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${current.container}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${current.iconColor}`} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

