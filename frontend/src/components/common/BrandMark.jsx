import { Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';

/**
 * Consistent SHEild AI top-left brand identity used across authentication and app layouts.
 */
export default function BrandMark({ to = ROUTES.LOGIN }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 rounded-md"
      aria-label="SHEild AI home"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-champagne/45 bg-plum/80">
        <Shield className="h-4 w-4 text-champagne" aria-hidden="true" />
      </span>
      <span className="font-serif text-2xl font-semibold tracking-tight text-warm-white">
        SHEild <span className="text-champagne">AI</span>
      </span>
    </Link>
  );
}

