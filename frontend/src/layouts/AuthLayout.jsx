import authMapBg from '../assets/images/auth-map-bg.jpg';
import BrandMark from '../components/common/BrandMark';
import { ROUTES } from '../constants/routes';

/**
 * Shared authentication layout used by Login and Registration pages.
 * Renders the decorative abstract city-map background and two-column layout:
 * brand messaging on the left and the authentication card on the right.
 */
export default function AuthLayout({ children }) {
  return (
    <div
      className="relative min-h-screen w-full bg-burgundy bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${authMapBg})` }}
    >
      {/* Subtle dark burgundy overlay to keep typography and the card clearly readable */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-plum/75 via-burgundy/45 to-plum/65"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-between px-5 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-10">
        {/* Top-left consistent SHEild AI brand mark */}
        <header className="flex items-center justify-between">
          <BrandMark to={ROUTES.LOGIN} />
        </header>

        {/* Main two-column hero + authentication card */}
        <main className="my-auto grid grid-cols-1 items-center gap-8 py-6 lg:grid-cols-12 lg:gap-10 lg:py-8">
          {/* Left column: headline, supporting text, and privacy labels */}
          <section
            aria-label="Platform overview"
            className="flex flex-col justify-between lg:col-span-6 xl:col-span-7 lg:min-h-[430px]"
          >
            <div className="max-w-lg">
              <h1 className="font-serif text-3xl font-semibold leading-[1.1] tracking-tight text-warm-white sm:text-5xl lg:text-[3.35rem]">
                Every journey, watched over by people you trust.
              </h1>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-grey-pink sm:text-base">
                Safe routes, live sharing with your chosen contacts, and one-tap SOS.
              </p>
            </div>

            {/* Privacy labels positioned below the decorative route area on desktop */}
            <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-16">
              <span className="inline-flex items-center rounded-full border border-champagne/55 bg-plum/75 px-4 py-1.5 text-xs font-medium text-champagne backdrop-blur-sm">
                Private by design
              </span>
              <span className="inline-flex items-center rounded-full border border-grey-pink/45 bg-plum/75 px-4 py-1.5 text-xs font-medium text-warm-white backdrop-blur-sm">
                You control sharing
              </span>
            </div>
          </section>

          {/* Right column: elevated authentication card */}
          <section className="flex w-full justify-center lg:col-span-6 xl:col-span-5 lg:justify-end">
            <div className="w-full max-w-[440px] rounded-2xl border border-mauve/45 bg-plum/90 p-6 shadow-2xl backdrop-blur-md sm:p-8">
              {children}
            </div>
          </section>
        </main>

        {/* Bottom spacer to keep vertical centering balanced on desktop */}
        <div className="hidden h-2 lg:block" aria-hidden="true" />
      </div>
    </div>
  );
}

