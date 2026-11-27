import { describe, expect, it } from 'vitest';
import { preferredGoogleLanguage } from './google-language';

describe('matching Google Translate languages', () => {
  it('prefers an exact regional language match', () => {
    expect(preferredGoogleLanguage(['fr-CA', 'en-US'], ['en', 'fr', 'fr-CA'])).toBe('fr-CA');
  });

  it('keeps Traditional and Simplified Chinese distinct', () => {
    expect(preferredGoogleLanguage(['zh-Hant-HK'], ['zh-CN', 'zh-TW'])).toBe('zh-TW');
    expect(preferredGoogleLanguage(['zh-Hans-SG'], ['zh-CN', 'zh-TW'])).toBe('zh-CN');
  });

  it('falls back to the base language and follows browser preference order', () => {
    expect(preferredGoogleLanguage(['es-MX'], ['es'])).toBe('es');
    expect(preferredGoogleLanguage(['x-unknown', 'de-AT', 'fr'], ['fr', 'de'])).toBe('de');
  });

  it('returns null when no browser language is supported', () => {
    expect(preferredGoogleLanguage(['x-unknown', 'und'], ['en', 'fr'])).toBeNull();
  });
});
