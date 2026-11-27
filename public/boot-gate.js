/*
 * Decides, before anything is drawn, whether the start-up loader may show.
 * It shows only when the HOME page is opened or reloaded: "/" or a bare
 * language address such as "/en", "/ja" or "/pt-BR". Every other page gets
 * the "bl-skip" class, which hides the loader (boot-loader.css) and makes
 * boot-loader.js remove it.
 */
(() => {
  const segments = globalThis.location.pathname.split('/').filter(Boolean);
  const isHome =
    segments.length === 0 ||
    (segments.length === 1 && /^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$/.test(segments[0]));
  if (!isHome) globalThis.document.documentElement.classList.add('bl-skip');
})();
