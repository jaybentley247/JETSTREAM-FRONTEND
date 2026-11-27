const LANGUAGE_ALIASES: Record<string, readonly string[]> = {
  fil: ['fil', 'tl'],
  he: ['he', 'iw'],
  iw: ['iw', 'he'],
  jv: ['jv', 'jw'],
  jw: ['jw', 'jv'],
  nb: ['nb', 'no'],
  no: ['no', 'nb'],
};

function languageCandidates(tag: string): string[] {
  const normalized = tag.trim().replaceAll('_', '-');
  const [language, ...subtags] = normalized.split('-');
  if (!language) return [];

  const lowerLanguage = language.toLowerCase();
  const script = subtags.find((part) => part.length === 4)?.toLowerCase();
  const region = subtags.find((part) => part.length === 2 || /^\d{3}$/.test(part))?.toUpperCase();
  const candidates = [normalized];

  if (lowerLanguage === 'zh') {
    const traditional = script === 'hant' || ['TW', 'HK', 'MO'].includes(region ?? '');
    candidates.push(traditional ? 'zh-TW' : 'zh-CN');
  }

  candidates.push(...(LANGUAGE_ALIASES[lowerLanguage] ?? [lowerLanguage]));
  return [...new Set(candidates.map((candidate) => candidate.toLowerCase()))];
}

/** Match browser language preferences to a code offered by Google Translate. */
export function preferredGoogleLanguage(
  browserLanguages: readonly string[],
  supportedCodes: readonly string[],
): string | null {
  const supported = new Map(supportedCodes.map((code) => [code.toLowerCase(), code]));

  for (const language of browserLanguages) {
    for (const candidate of languageCandidates(language)) {
      const code = supported.get(candidate);
      if (code) return code;
    }
  }

  return null;
}
