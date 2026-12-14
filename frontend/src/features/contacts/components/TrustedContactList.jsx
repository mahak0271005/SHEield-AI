import { Phone, Star, Trash2 } from 'lucide-react';

/**
 * Displays saved trusted contacts with primary badge and optional remove action.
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
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-medium text-warm-white">
                {contact.name}
              </p>
              <span className="rounded-full border border-mauve/50 bg-plum/70 px-2 py-0.5 text-[10px] text-grey-pink">
                {contact.relationship}
              </span>
              {contact.isPrimary && (
                <span className="inline-flex items-center gap-1 rounded-full border border-champagne/45 bg-champagne/10 px-2 py-0.5 text-[10px] font-medium text-champagne">
                  <Star className="h-2.5 w-2.5" aria-hidden="true" />
                  Primary
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-grey-pink">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 text-champagne/80" aria-hidden="true" />
                {contact.phoneNumber}
              </span>
              {!compact && contact.email && (
                <span className="truncate">{contact.email}</span>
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

