import { cn } from '../../lib/cn';
import logoDark from '../../assets/brand/jetstream-express-logo-dark.png';
import logoLight from '../../assets/brand/jetstream-express-logo-light.png';
import markDark from '../../assets/brand/jetstream-express-mark-dark.png';
import markLight from '../../assets/brand/jetstream-express-mark-light.png';

type Tone = 'auto' | 'ink' | 'paper';

interface LogoMarkProps {
  className?: string;
  tone?: Tone;
  title?: string;
}

export function LogoMark({ className, tone = 'auto', title }: LogoMarkProps) {
  const imageClassName = cn('shrink-0 object-contain', className);
  if (tone === 'auto') {
    return (
      <>
        <img
          src={markLight}
          width={328}
          height={183}
          alt={title ?? ''}
          aria-hidden={title ? undefined : true}
          decoding="async"
          className={cn(imageClassName, 'theme-logo-light')}
        />
        <img
          src={markDark}
          width={328}
          height={183}
          alt={title ?? ''}
          aria-hidden={title ? undefined : true}
          decoding="async"
          className={cn(imageClassName, 'theme-logo-dark')}
        />
      </>
    );
  }

  return (
    <img
      src={tone === 'ink' ? markLight : markDark}
      width={328}
      height={183}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      decoding="async"
      className={cn('shrink-0 object-contain', className)}
    />
  );
}

interface LogoProps {
  className?: string;
  /** "auto" follows the page theme; "ink" and "paper" force a variant. */
  tone?: Tone;
}

export function Logo({ className, tone = 'auto' }: LogoProps) {
  const imageClassName = 'h-8 w-auto sm:h-10';
  return (
    <span
      role="img"
      aria-label="Jetstream Express"
      className={cn('inline-flex shrink-0', className)}
    >
      {tone === 'auto' ? (
        <>
          <img
            src={logoLight}
            width={942}
            height={183}
            alt=""
            aria-hidden
            translate="no"
            decoding="async"
            className={cn(imageClassName, 'theme-logo-light')}
          />
          <img
            src={logoDark}
            width={942}
            height={183}
            alt=""
            aria-hidden
            translate="no"
            decoding="async"
            className={cn(imageClassName, 'theme-logo-dark')}
          />
        </>
      ) : (
        <img
          src={tone === 'ink' ? logoLight : logoDark}
          width={942}
          height={183}
          alt=""
          aria-hidden
          translate="no"
          decoding="async"
          className={imageClassName}
        />
      )}
    </span>
  );
}
