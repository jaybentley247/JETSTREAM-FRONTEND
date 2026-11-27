import { useTranslation } from 'react-i18next';
import { Container } from '../../components/ui/Container';
import { Reveal } from '../../components/ui/Reveal';
import { SectionHeading } from '../../components/ui/SectionHeading';

/*
 * Every point here describes something the platform actually does
 * (tracking history, explicit exception statuses, support linked to
 * tracking numbers). No unverifiable claims or invented statistics.
 */
const REASONS = ['oneNumber', 'handovers', 'problems', 'support'] as const;

export function WhySection() {
  const { t } = useTranslation('home');
  return (
    <section aria-labelledby="why-title" className="bg-sky py-20 text-ink sm:py-28">
      <Container className="grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <Reveal>
          <SectionHeading
            id="why-title"
            tone="sky"
            index="03"
            eyebrow={t('why.eyebrow')}
            title={t('why.title')}
          />
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink">{t('why.intro')}</p>
        </Reveal>
        <ol className="grid gap-px overflow-hidden rounded-md bg-ink/15 sm:grid-cols-2">
          {REASONS.map((r, i) => (
            <li key={r} className="bg-sky">
              <Reveal delay={i * 0.06} className="flex h-full flex-col gap-4 p-7 sm:p-8">
                <span className="type-data text-sm text-ink">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="text-xl font-[680] [font-stretch:108%]">
                  {t(`why.reasons.${r}.title`)}
                </h3>
                <p className="leading-relaxed text-ink">{t(`why.reasons.${r}.body`)}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
