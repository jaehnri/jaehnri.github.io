// The journal is new! A red pen circles it in the menu, until people open it.
// This runs in the <head>, before the menu shows up. Otherwise, the circle would blink.
const page = document.documentElement;

if (location.pathname === '/journal/') {
  localStorage.setItem('opened-journal', 'yes');
} else if (!localStorage.getItem('opened-journal')) {
  page.classList.add('new-journal');

  // The pen only draws it once. After that, it's already there when people change pages.
  if (!sessionStorage.getItem('drew-circle')) {
    page.classList.add('draw-circle');
    sessionStorage.setItem('drew-circle', 'yes');
  }
}
