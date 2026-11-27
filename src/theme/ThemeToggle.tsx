import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/cn';
import { useTheme } from './theme-context';

export function ThemeToggle({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const { t } = useTranslation();
  const { preference, cyclePreference } = useTheme();
  const next = preference === 'system' ? 'light' : preference === 'light' ? 'dark' : 'system';
  const label = t('theme.cycle', {
    current: t(`theme.${preference}`),
    next: t(`theme.${next}`),
  });
  const Icon = preference === 'system' ? Monitor : preference === 'light' ? Sun : Moon;

  return (
    <button
      type="button"
      data-testid="theme-toggle"
      onClick={cyclePreference}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-sm transition-colors',
        tone === 'dark'
          ? 'text-white/85 hover:bg-white/10 hover:text-white focus-visible:outline-white'
          : 'text-ink hover:bg-ink/10 focus-visible:outline-ink',
      )}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
