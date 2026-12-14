import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Clock,
  Lock,
  MapPin,
  Navigation,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import authMapBg from '../../../assets/images/auth-map-bg.jpg';
import AlertBanner from '../../../components/ui/AlertBanner';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../context/AuthContext';
import TrustedContactList from '../../contacts/components/TrustedContactList';
import { contactService } from '../../contacts/services/contactService';
import { profileService } from '../services/profileService';

/**
 * Step 3 of the SHEild AI workflow: User Dashboard (Map, status, history).
 * Presents current readiness without requesting live browser GPS automatically.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const userKey = user?.email || user?.id;
  const firstName = user?.fullName?.split(' ')[0] || 'there';

  const [contacts, setContacts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      try {
        const [contactList, userProfile] = await Promise.all([
          contactService.listContacts(userKey),
          profileService.getProfile(userKey),
        ]);

        if (isMounted) {
          setContacts(contactList);
          setProfile(userProfile);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to load dashboard details.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, [userKey]);

  const activeChannels = profile?.alertChannels
    ? Object.entries(profile.alertChannels)
        .filter(([, enabled]) => Boolean(enabled))
        .map(([key]) => (key === 'inApp' ? 'In-app' : key.toUpperCase()))
    : [];

  const recentActivity = [
    {
      id: 'activity-readiness',
      title: 'Safety monitoring is on standby',
      detail: 'Live GPS stays off until you begin a Safe Journey or trigger SOS.',
      time: 'Current status',
    },
    ...(contacts.length > 0
      ? [
          {
            id: 'activity-contacts',
            title: `${contacts.length} trusted ${contacts.length === 1 ? 'contact' : 'contacts'} connected`,
            detail: `Primary contact: ${contacts.find((c) => c.isPrimary)?.name || contacts[0].name}`,
            time: 'Ready for alerts',
          },
        ]
      : []),
    ...(profile?.onboardingCompleted
      ? [
          {
            id: 'activity-profile',
            title: 'Safety profile configured',
            detail: `${profile.city || 'Area set'} • ${profile.checkInIntervalMinutes}-minute check-in default`,
            time: 'Completed',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Status & Welcome Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-mauve/40 bg-plum/90 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-teal/50 bg-teal/15 px-3 py-1 text-xs font-medium text-warm-white">
            <span className="h-2 w-2 rounded-full bg-teal" aria-hidden="true" />
            <span>Protected &amp; Ready</span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-warm-white">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-grey-pink sm:text-sm">
            <Lock className="h-3.5 w-3.5 shrink-0 text-champagne" aria-hidden="true" />
            <span>
              No active journey. Location sharing remains paused until you start a journey or SOS.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to={ROUTES.EMERGENCY}
            className="inline-flex items-center gap-2 rounded-lg bg-rose px-4 py-2.5 text-xs font-medium text-warm-white transition-colors hover:bg-muted-pink"
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>One-Tap SOS</span>
          </Link>
          <Link
            to={ROUTES.JOURNEY}
            className="inline-flex items-center gap-2 rounded-lg border border-teal/60 bg-teal/20 px-4 py-2.5 text-xs font-medium text-warm-white transition-colors hover:bg-teal/35"
          >
            <Navigation className="h-4 w-4 text-champagne" aria-hidden="true" />
            <span>Start Safe Journey</span>
          </Link>
        </div>
      </section>

      {error && <AlertBanner type="error" message={error} />}

      {/* Onboarding reminder banner if user skipped Step 2 or Step 3 */}
      {!isLoading && (contacts.length === 0 || !profile?.onboardingCompleted) && (
        <AlertBanner
          type="info"
          message="Finish your safety setup by adding a trusted contact and saving your safety profile preferences."
        />
      )}

      {/* Three Core Pillars Quick Navigation */}
      <section aria-label="Core safety modules" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          to={ROUTES.EMERGENCY}
          className="group rounded-2xl border border-mauve/40 bg-plum/85 p-5 transition-colors hover:border-rose/70"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose/50 bg-rose/15 text-muted-pink">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium text-champagne group-hover:underline">
              Open SOS
            </span>
          </div>
          <h2 className="mt-3 font-serif text-lg font-semibold text-warm-white">
            SOS Emergency
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-grey-pink">
            Alert trusted contacts immediately with live location when you need urgent help.
          </p>
        </Link>

        <Link
          to={ROUTES.JOURNEY}
          className="group rounded-2xl border border-mauve/40 bg-plum/85 p-5 transition-colors hover:border-teal/70"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-teal/55 bg-teal/15 text-teal">
              <Navigation className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium text-champagne group-hover:underline">
              Plan route
            </span>
          </div>
          <h2 className="mt-3 font-serif text-lg font-semibold text-warm-white">
            Safe Journey
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-grey-pink">
            Set destination, ETA, and automated check-ins shared with your chosen contacts.
          </p>
        </Link>

        <Link
          to={ROUTES.AI_ASSISTANT}
          className="group rounded-2xl border border-mauve/40 bg-plum/85 p-5 transition-colors hover:border-champagne/70"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-champagne/45 bg-champagne/10 text-champagne">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium text-champagne group-hover:underline">
              Ask assistant
            </span>
          </div>
          <h2 className="mt-3 font-serif text-lg font-semibold text-warm-white">
            AI Safety Assistant
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-grey-pink">
            Get grounded personal safety guidance with verified sources and risk context.
          </p>
        </Link>
      </section>

      {/* Main Grid: Map Overview + Trusted Contacts & Profile */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Map & Readiness Card */}
        <section className="rounded-2xl border border-mauve/40 bg-plum/90 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-semibold text-warm-white">
                Safety Map Overview
              </h2>
              <p className="mt-0.5 text-xs text-grey-pink">
                Decorative preview — live GPS activates only during an active Safe Journey or SOS.
              </p>
            </div>
            <Link
              to={ROUTES.PROFILE}
              className="text-xs font-medium text-champagne hover:underline"
            >
              Edit area
            </Link>
          </div>

          <div
            className="relative mt-4 flex min-h-[250px] flex-col justify-between overflow-hidden rounded-xl border border-mauve/45 bg-burgundy bg-cover bg-center p-5"
            style={{ backgroundImage: `url(${authMapBg})` }}
          >
            <div
              className="absolute inset-0 bg-gradient-to-t from-plum/90 via-burgundy/40 to-plum/60"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-plum/85 px-3 py-1 text-xs font-medium text-champagne backdrop-blur-sm">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {profile?.city || 'Primary area not set'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-grey-pink/40 bg-plum/85 px-3 py-1 text-xs text-warm-white backdrop-blur-sm">
                <Clock className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                Check-in: Every {profile?.checkInIntervalMinutes || 30} min
              </span>
            </div>

            <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 pt-16">
              <div>
                <p className="text-xs font-medium text-champagne">Private by design</p>
                <p className="mt-0.5 text-xs text-grey-pink">
                  Alert channels:{' '}
                  <span className="text-warm-white">
                    {activeChannels.length > 0 ? activeChannels.join(', ') : 'Not configured'}
                  </span>
                </p>
              </div>

              <Link
                to={ROUTES.JOURNEY}
                className="rounded-lg border border-mauve/60 bg-plum/90 px-3.5 py-2 text-xs font-medium text-warm-white transition-colors hover:border-champagne/60"
              >
                Open Journey Map
              </Link>
            </div>
          </div>
        </section>

        {/* Trusted Contacts & Profile Summary */}
        <section className="flex flex-col justify-between rounded-2xl border border-mauve/40 bg-plum/90 p-6 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-warm-white">
                <Users className="h-4 w-4 text-champagne" aria-hidden="true" />
                <span>Trusted Contacts</span>
              </h2>
              <Link
                to={ROUTES.CONTACTS}
                className="text-xs font-medium text-champagne hover:underline"
              >
                Manage
              </Link>
            </div>

            {isLoading ? (
              <p className="text-xs text-grey-pink">Loading trusted contacts...</p>
            ) : (
              <TrustedContactList contacts={contacts} compact />
            )}
          </div>

          <div className="mt-5 rounded-xl border border-mauve/35 bg-wine/55 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium text-warm-white">
                <ShieldCheck className="h-4 w-4 text-teal" aria-hidden="true" />
                Safety Profile
              </span>
              <Link
                to={ROUTES.PROFILE}
                className="font-medium text-champagne hover:underline"
              >
                Edit
              </Link>
            </div>
            <p className="mt-2 text-grey-pink">
              Emergency note:{' '}
              <span className="text-warm-white">
                {profile?.emergencyNote || 'None added yet.'}
              </span>
            </p>
          </div>
        </section>
      </div>

      {/* Activity & History */}
      <section className="rounded-2xl border border-mauve/40 bg-plum/90 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-warm-white">
              Recent Activity &amp; History
            </h2>
            <p className="mt-0.5 text-xs text-grey-pink">
              Journeys, SOS events, and alert audit logs will appear here.
            </p>
          </div>
          <Link
            to={ROUTES.NOTIFICATIONS}
            className="text-xs font-medium text-champagne hover:underline"
          >
            View alerts
          </Link>
        </div>

        <ul className="mt-4 divide-y divide-mauve/30">
          {recentActivity.map((item) => (
            <li
              key={item.id}
              className="flex flex-col justify-between gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-medium text-warm-white">{item.title}</p>
                <p className="text-xs text-grey-pink">{item.detail}</p>
              </div>
              <span className="text-xs text-champagne">{item.time}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

