import { useTranslation } from 'react-i18next';
import fulfilment768 from '../../assets/hero/fulfilment-floor-768.webp';
import fulfilment1280 from '../../assets/hero/fulfilment-floor-1280.webp';
import fulfilment1920 from '../../assets/hero/fulfilment-floor-1920.webp';
import { Container } from '../../components/ui/Container';
import { Reveal } from '../../components/ui/Reveal';
import { SectionHeading } from '../../components/ui/SectionHeading';

const fulfilmentSrcSet = `${fulfilment768} 768w, ${fulfilment1280} 1280w, ${fulfilment1920} 1920w`;

export function AboutSection() {
  const { t } = useTranslation('home');
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-16 py-20 sm:py-28">
      <Container className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
        <Reveal>
          <SectionHeading
            id="about-title"
            index="01"
            eyebrow={t('about.eyebrow')}
            title={t('about.title')}
          />
          <div className="mt-8 flex max-w-2xl flex-col gap-5 text-lg leading-relaxed text-ink-600">
            <p>{t('about.paragraph1')}</p>
            <p>{t('about.paragraph2')}</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <figure className="relative aspect-[5/4] overflow-hidden rounded-lg border border-fog bg-fog-200/60">
            <img
              src={fulfilment1280}
              srcSet={fulfilmentSrcSet}
              sizes="(min-width: 1024px) 50vw, 100vw"
              alt={t('about.imageAlt')}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-linear-to-t from-[#081525]/65 via-[#081525]/5 to-[#081525]/25"
            />
            <figcaption className="type-label absolute top-4 start-5 text-white">
              {t('about.badge')}
            </figcaption>
          </figure>
        </Reveal>
      </Container>
    </section>
  );
}
