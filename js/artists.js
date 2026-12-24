// Suggests the artists I listen to the most: "put men i trust in my queue".
const artistTime = 1300; // Milliseconds for each artist, including the animation
const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)');

const queueWord = document.getElementById('queue-word');
let artists = [];
let artistsLeft = []; // The ones who haven't shown up in this round
let currentArtist; // The line starts with "something"

// Everyone shows up once, in a random order. Then they start over, in another one.
function pickArtist() {
  if (artistsLeft.length === 0) {
    artistsLeft = artists.filter(artist => artist !== currentArtist); // Never twice in a row
  }

  const index = Math.floor(Math.random() * artistsLeft.length);
  return artistsLeft.splice(index, 1)[0];
}

function showNextArtist() {
  if (isBusy()) {
    return;
  }

  const oldWidth = queueWord.offsetWidth;
  currentArtist = pickArtist();

  const name = document.createElement('span');
  name.append(...splitLetters(currentArtist));
  name.style.display = 'inline-block';
  queueWord.replaceChildren(name);

  // The name rolls in from below while the rest of the line makes room for it
  const animation = { duration: 300, easing: 'ease-out' };
  queueWord.animate([{ width: `${oldWidth}px` }, { width: `${queueWord.offsetWidth}px` }], animation);
  name.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], animation);
}

// Clicking an artist searches for their songs. Typing replaces the name.
queueLine.addEventListener('click', () => {
  if (currentArtist) {
    queueSearch.value = currentArtist;
    queueSearch.select();
    searchSongs();
  }
});

fetch(`${backendURL}/top-artists`)
  .then(response => response.json())
  .then(names => {
    artists = names.map(name => name.toLowerCase());
    if (artists.length > 1 && !wantsLessMotion.matches) {
      startShow(); // In acts.js
    }
  })
  .catch(error => {
    console.error('Error fetching the artists:', error); // The line keeps saying "something"
  });
