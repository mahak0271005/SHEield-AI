import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';

/**
 * Minimal placeholder rendered for future protected modules until they are implemented.
 */
export default function FeaturePlaceholder({ title, description }) {
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-mauve/40 bg-plum/90 p-8 text-center shadow-xl">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-champagne/40 bg-wine">
        <ShieldCheck className="h-6 w-6 text-champagne" aria-hidden="true" />
      </div>

      <h1 className="font-serif text-2xl font-semibold text-warm-white">{title}</h1>
      <p className="mt-2 text-sm text-grey-pink">{description}</p>

      {user && (
        <p className="mt-4 text-xs text-champagne">
          Signed in as {user.fullName || user.email}
        </p>
      )}

      <div className="mt-6 flex justify-center">
        <Button variant="secondary" className="max-w-xs" onClick={logout}>
          Sign out
        </Button>
      </div>
    </div>
  );
}

