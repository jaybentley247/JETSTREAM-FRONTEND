(() => {
  let preference = 'system';
  try {
    preference = globalThis.localStorage.getItem('jetstream-express.theme') || 'system';
  } catch {
    // The system preference remains available when browser storage is blocked.
  }

  const dark =
    preference === 'dark' ||
    (preference !== 'light' && globalThis.matchMedia('(prefers-color-scheme: dark)').matches);
  globalThis.document.documentElement.classList.toggle('dark', dark);
  globalThis.document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
})();
