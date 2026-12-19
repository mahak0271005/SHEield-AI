import { Mail, Phone, Trash2 } from 'lucide-react';

/**
 * Displays saved trusted contacts (name, phone, optional email) with optional remove action.
 */
export default function TrustedContactList({ contacts, onRemove, compact = false }) {
  if (!contacts || contacts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-mauve/45 bg-wine/35 px-4 py-4 text-center text-xs text-grey-pink">
        No trusted contacts added yet. Add at least one person you trust for alerts and SOS.
      </div>
    );
  }

  return (
    <ul className="space-y-2.5" aria-label="Trusted contacts list">
      {contacts.map((contact) => (
        <li
          key={contact.id}
          className="flex items-center justify-between gap-3 rounded-xl border border-mauve/40 bg-wine/65 px-3.5 py-2.5"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-warm-white">
              {contact.name}
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-grey-pink">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 text-champagne/80" aria-hidden="true" />
                {contact.phone}
              </span>
              {!compact && contact.email && (
                <span className="inline-flex items-center gap-1 truncate">
                  <Mail className="h-3 w-3 text-champagne/80" aria-hidden="true" />
                  {contact.email}
                </span>
              )}
            </div>
          </div>

          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(contact.id)}
              aria-label={`Remove ${contact.name}`}
              className="cursor-pointer rounded-lg p-1.5 text-grey-pink transition-colors hover:bg-plum/70 hover:text-muted-pink focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/70"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
