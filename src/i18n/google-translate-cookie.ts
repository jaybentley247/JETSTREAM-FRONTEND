export function clearGoogleTranslatePreference() {
  document.cookie = 'googtrans=; Max-Age=0; path=/';
  document.querySelectorAll<HTMLSelectElement>('select.goog-te-combo').forEach((select) => {
    select.value = '';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
