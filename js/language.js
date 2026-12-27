// The site is in Portuguese for browsers in Portuguese, and in English for all the others. The
// button in the corner changes it.
// This runs in the <head>, before the page shows up. Otherwise, the words would blink.
const language = pickLanguage();
document.documentElement.lang = language;

function pickLanguage() {
  if (location.pathname === '/write/') {
    return 'en'; // Only I use it
  }

  const browserLanguage = navigator.language.startsWith('pt') ? 'pt' : 'en';
  try {
    return localStorage.getItem('language') || browserLanguage;
  } catch (error) {
    console.error('Error loading the language:', error);
    return browserLanguage;
  }
}

// For the texts in the scripts. The ones in the pages have both languages, and language.css hides
// one of them.
function translate(english, portuguese) {
  return language === 'pt' ? portuguese : english;
}

function changeLanguage() {
  localStorage.setItem('language', translate('pt', 'en'));
  location.reload();
}
