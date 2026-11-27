import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { useLocale } from './locale-context';
import { preferredGoogleLanguage } from './google-language';
import { readSavedLocale } from './preference';

interface TranslateElementOptions {
  pageLanguage: string;
  autoDisplay: boolean;
}

interface TranslateElementConstructor {
  new (options: TranslateElementOptions, elementId: string): unknown;
}

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement?: TranslateElementConstructor;
      };
    };
    jetstreamGoogleTranslateInit?: () => void;
  }
}

const SCRIPT_ID = 'jetstream-google-translate-script';
let translateApiPromise: Promise<TranslateElementConstructor> | null = null;
let automaticTranslationApplied = false;

function loadTranslateElement(): Promise<TranslateElementConstructor> {
  const existing = window.google?.translate?.TranslateElement;
  if (existing) return Promise.resolve(existing);
  if (translateApiPromise) return translateApiPromise;

  translateApiPromise = new Promise((resolve, reject) => {
    let settled = false;
    let timeoutId = 0;
    const script = document.createElement('script');
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      window.jetstreamGoogleTranslateInit = undefined;
      script.remove();
      translateApiPromise = null;
      reject(error);
    };
    const ready = () => {
      if (settled) return;
      const TranslateElement = window.google?.translate?.TranslateElement;
      if (!TranslateElement) {
        fail(new Error('Google Translate loaded without its language selector.'));
        return;
      }
      settled = true;
      window.clearTimeout(timeoutId);
      window.jetstreamGoogleTranslateInit = undefined;
      resolve(TranslateElement);
    };

    window.jetstreamGoogleTranslateInit = ready;
    script.id = SCRIPT_ID;
    script.async = true;
    script.src =
      'https://translate.google.com/translate_a/element.js?cb=jetstreamGoogleTranslateInit';
    script.onerror = () => fail(new Error('Google Translate failed to load.'));
    timeoutId = window.setTimeout(
      () => fail(new Error('Google Translate did not respond in time.')),
      15_000,
    );
    document.head.append(script);
  });

  return translateApiPromise;
}

function applyBrowserLanguage(select: HTMLSelectElement) {
  if (automaticTranslationApplied || readSavedLocale()) return;
  if (document.cookie.split(';').some((cookie) => cookie.trim().startsWith('googtrans='))) return;

  const browserLanguages = navigator.languages.length ? navigator.languages : [navigator.language];
  const supportedCodes = Array.from(select.options, (option) => option.value).filter(Boolean);
  const target = preferredGoogleLanguage(browserLanguages, supportedCodes);

  if (!target || target.toLowerCase() === 'en') return;
  automaticTranslationApplied = true;
  select.value = target;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

export function GoogleTranslateSelector({
  className,
  tone = 'light',
}: {
  className?: string;
  tone?: 'light' | 'dark';
}) {
  const locale = useLocale();
  const hostRef = useRef<HTMLDivElement>(null);
  const hostId = `google-translate-${useId().replace(/:/g, '')}`;
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const widgetHost = host;

    let active = true;
    let observer: MutationObserver | undefined;
    let selectorTimeout = 0;

    const reportUnavailable = (error: unknown) => {
      if (!active) return;
      console.error(
        'Google Translate is unavailable; the site language menu remains available.',
        error,
      );
      setUnavailable(true);
    };

    const initialize = (TranslateElement: TranslateElementConstructor) => {
      if (!active) return;
      observer = new MutationObserver(() => prepareSelector());
      observer.observe(widgetHost, { childList: true, subtree: true });

      try {
        new TranslateElement(
          {
            pageLanguage: locale.code === 'en-XA' || locale.code === 'ar-XB' ? 'en' : locale.code,
            autoDisplay: false,
          },
          hostId,
        );
      } catch (error) {
        observer.disconnect();
        reportUnavailable(error);
        return;
      }

      if (!prepareSelector()) {
        selectorTimeout = window.setTimeout(() => {
          observer?.disconnect();
          reportUnavailable(new Error('Google Translate did not create its language selector.'));
        }, 10_000);
      }
    };

    function prepareSelector() {
      const select = widgetHost.querySelector<HTMLSelectElement>('select.goog-te-combo');
      if (!select) return false;
      observer?.disconnect();
      window.clearTimeout(selectorTimeout);
      select.setAttribute('aria-label', 'Google Translate language');
      select.title = 'Translate this page with Google Translate';
      if (locale.code === 'en') applyBrowserLanguage(select);
      return true;
    }

    void loadTranslateElement().then(initialize).catch(reportUnavailable);

    return () => {
      active = false;
      observer?.disconnect();
      window.clearTimeout(selectorTimeout);
      widgetHost.replaceChildren();
    };
  }, [hostId, locale.code]);

  return (
    <div
      data-testid="google-translate-widget"
      className={cn(
        'google-translate-widget notranslate',
        tone === 'dark' ? 'google-translate-widget-dark' : 'google-translate-widget-light',
        className,
      )}
      translate="no"
    >
      <div id={hostId} ref={hostRef} />
      {unavailable && (
        <span role="status" className="sr-only">
          Google Translate is unavailable. Use the site language selector instead.
        </span>
      )}
    </div>
  );
}
