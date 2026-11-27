import { SHIPPING_METHODS, SHIPPING_METHOD_INFO } from '@jetstream-express/shared';
import { Trans, useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Container } from '../../components/ui/Container';
import { useLocalePath } from '../../i18n/locale-context';
import { TrackingForm } from '../tracking/TrackingForm';
import { HeroBackground } from './HeroBackground';

export function HeroSection() {
  const navigate = useNavigate();
  const localePath = useLocalePath();
  const { t } = useTranslation('home');
  const { t: tShipment } = useTranslation('shipment');

  return (
    <section
      id="track"
      aria-labelledby="hero-title"
      className="relative scroll-mt-16 overflow-hidden bg-sky text-ink"
    >
      <HeroBackground />

      <Container className="relative grid min-h-[42rem] w-full items-center gap-10 py-14 sm:min-h-[46rem] sm:py-20 lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)] lg:gap-16 lg:py-24">
        <div data-testid="hero-copy-panel" className="w-full max-w-3xl text-white">
          <p className="type-label mb-6 flex items-center gap-3 text-white">
            <span className="size-1.5 rounded-full bg-signal" aria-hidden />
            {t('hero.eyebrow')}
          </p>
          <h1 id="hero-title" className="type-hero text-[2.8rem] sm:text-[4rem] xl:text-[4.9rem]">
            <Trans
              t={t}
              i18nKey="hero.title"
              components={{ highlight: <span className="text-white" /> }}
            />
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/90 sm:text-xl">
            {t('hero.intro')}
          </p>
        </div>

        <div data-testid="hero-tracking-panel" className="w-full max-w-2xl lg:justify-self-end">
          <TrackingForm
            size="hero"
            surface="dark"
            onTrack={(tn) => navigate(localePath(`/track/${tn}`))}
          />
          <p className="mt-1 max-w-xl text-sm text-white/90">
            <Trans
              t={t}
              i18nKey="hero.numberHint"
              components={{ code: <span className="type-data text-white" /> }}
            />
          </p>
        </div>
      </Container>

      {/* Service codes strip */}
      <div className="relative border-t border-ink/20 bg-paper/80 backdrop-blur-md">
        <Container>
          <ul className="grid grid-cols-2 sm:grid-cols-4">
            {SHIPPING_METHODS.map((m, i) => {
              const info = SHIPPING_METHOD_INFO[m];
              return (
                <li key={m} className={i > 0 ? 'sm:border-s sm:border-ink/20 sm:ps-5' : undefined}>
                  <Link
                    to={localePath('/services')}
                    className="group flex items-center justify-between gap-3 py-4 text-sm text-ink transition-colors hover:text-ink sm:pe-5"
                  >
                    <span className="flex items-baseline gap-3">
                      <span translate="no" className="type-data text-xs text-ink">
                        {info.code}
                      </span>
                      {tShipment(`method.${m}.label`)}
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="hidden size-4 opacity-0 transition-opacity group-hover:opacity-100 sm:block rtl:-scale-x-100"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </div>
    </section>
  );
}
