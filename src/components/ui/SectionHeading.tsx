import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface SectionHeadingProps {
  /** Manifest-style section number, e.g. "02". */
  index: string;
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  tone?: 'light' | 'sky';
  className?: string;
  id?: string;
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  intro,
  tone = 'light',
  className,
  id,
}: SectionHeadingProps) {
  const sky = tone === 'sky';
  return (
    <div className={cn('max-w-3xl', className)}>
      <p className="mb-5 flex items-center gap-3">
        <span className="type-data text-sm text-ink">{index}</span>
        <span className={cn('h-px w-8', sky ? 'bg-ink/25' : 'bg-ink/20')} aria-hidden />
        <span className="type-label text-ink">{eyebrow}</span>
      </p>
      <h2 id={id} className="type-display text-[2rem] sm:text-5xl">
        {title}
      </h2>
      {intro && (
        <p className={cn('mt-5 text-lg leading-relaxed', sky ? 'text-ink' : 'text-ink-600')}>
          {intro}
        </p>
      )}
    </div>
  );
}
