// Suggests the artists I listen to the most: "put men i trust in my queue".
const artistTime = 1300; // Milliseconds for each artist, including the animation
const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)');

const queueWord = document.getElementById('queue-word');
let artists = [];
let currentArtist = -1; // The line starts with "something"

function showNextArtist() {
  // Keep still while someone is about to click it
  if (queueLine.hidden || queueLine.matches(':hover, :focus-visible')) {
    return;
  }

  const oldWidth = queueWord.offsetWidth;
  currentArtist = (currentArtist + 1) % artists.length;

  const name = document.createElement('span');
  name.textContent = artists[currentArtist];
  name.style.display = 'inline-block';
  queueWord.replaceChildren(name);

  // The name rolls in from below while the rest of the line makes room for it
  const animation = { duration: 300, easing: 'ease-out' };
  queueWord.animate([{ width: `${oldWidth}px` }, { width: `${queueWord.offsetWidth}px` }], animation);
  name.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], animation);
}

// Clicking an artist searches for their songs. Typing replaces the name.
queueLine.addEventListener('click', () => {
  if (currentArtist >= 0) {
    queueSearch.value = artists[currentArtist];
    queueSearch.select();
    searchSongs();
  }
});

fetch(`${backendURL}/top-artists`)
  .then(response => response.json())
  .then(names => {
    artists = names.map(name => name.toLowerCase());
    if (artists.length > 0 && !wantsLessMotion.matches) {
      setInterval(showNextArtist, artistTime);
    }
  })
  .catch(error => {
    console.error('Error fetching the artists:', error); // The line keeps saying "something"
  });
