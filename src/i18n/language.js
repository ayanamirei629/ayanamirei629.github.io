// A fresh visit starts in English. Keep explicit switches across the two pages in this tab.
const key = 'portfolio-language';

export function initialLanguage() {
  try {
    if (sessionStorage.getItem(key) === 'zh') return 'zh';
  } catch { /* Storage is optional. */ }
  return 'en';
}

export function syncLanguage(language) {
  document.documentElement.lang = language;
  try { sessionStorage.setItem(key, language); } catch { /* Storage is optional. */ }
}
