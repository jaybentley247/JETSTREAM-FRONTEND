import { useTranslation } from 'react-i18next';
import { AboutSection } from '../features/home/AboutSection';
import { HowTrackingWorksSection } from '../features/home/HowTrackingWorksSection';
import { ServicesSection } from '../features/home/ServicesSection';
import { WhySection } from '../features/home/WhySection';

export function AboutPage() {
  const { t } = useTranslation();
  return (
    <>
      <title>{`${t('nav.about')} | Jetstream Express`}</title>
      <h1 className="sr-only">{t('nav.about')}</h1>
      <AboutSection />
      <WhySection />
    </>
  );
}

export function ServicesPage() {
  const { t } = useTranslation();
  return (
    <>
      <title>{`${t('nav.services')} | Jetstream Express`}</title>
      <h1 className="sr-only">{t('nav.services')}</h1>
      <ServicesSection />
    </>
  );
}

export function HowTrackingWorksPage() {
  const { t } = useTranslation();
  return (
    <>
      <title>{`${t('nav.howTrackingWorks')} | Jetstream Express`}</title>
      <h1 className="sr-only">{t('nav.howTrackingWorks')}</h1>
      <HowTrackingWorksSection />
    </>
  );
}
