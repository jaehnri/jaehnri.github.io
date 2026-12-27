// Changes what the line asks for. The artists I listen to the most take turns with other things,
// so that people know what they can recommend.
const queueBefore = document.getElementById('queue-before');
const queueWord = document.getElementById('queue-word');
const queueAfter = document.getElementById('queue-after');

const ideas = translate(
  ['your favorite song', 'an album you love', 'a song to dance to', 'a song for rainy days'],
  ['sua música favorita', 'um álbum que você ama', 'uma música pra dançar', 'um som pra dia chuvoso'],
);
let artists = [];
let artistsLeft = []; // The ones who haven't shown up in this round
let currentArtist; // If the line is showing one

queueLine.ariaLabel = queueLine.innerText; // Screen readers shouldn't read letter by letter
for (const words of [queueBefore, queueWord, queueAfter]) {
  words.replaceChildren(...splitLetters(words.innerText));
}

// Everyone shows up once, in a random order. Then they start over, in another one.
function pickArtist() {
  if (artistsLeft.length === 0) {
    artistsLeft = artists.filter(artist => artist !== currentArtist); // Never twice in a row
  }

  const index = Math.floor(Math.random() * artistsLeft.length);
  return artistsLeft.splice(index, 1)[0];
}

function pickIdea() {
  const idea = ideas.shift();
  ideas.push(idea);
  return idea;
}

function showNextWords() {
  if (isBusy() || line !== queueLine) { // Only in its turn, if there are other lines
    return;
  }

  currentArtist = currentArtist ? null : pickArtist();
  const [before, after] = currentTrackData?.is_playing
    ? translate(['put ', ' in my queue'], ['põe ', ' na minha fila'])
    : translate(['recommend me ', ''], ['me indica ', '']);
  queueBefore.replaceChildren(...splitLetters(before));
  queueAfter.replaceChildren(...splitLetters(after));

  const oldWidth = queueWord.offsetWidth;
  const word = document.createElement('span');
  word.append(...splitLetters(currentArtist || pickIdea()));
  word.style.display = 'inline-block';
  queueWord.replaceChildren(word);

  // The word rolls in from below while the rest of the line makes room for it
  const animation = { duration: 300, easing: 'ease-out' };
  queueWord.animate([{ width: `${oldWidth}px` }, { width: `${queueWord.offsetWidth}px` }], animation);
  word.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], animation);
}

// Clicking an artist searches for their songs. Typing replaces the name.
queueLine.addEventListener('click', () => {
  if (currentArtist) {
    queueSearch.value = currentArtist;
    queueSearch.select();
    searchSongs();
  }
});

// The show doesn't wait for the artists, since the backend can take a while to wake up
startShow(showNextWords); // In acts.js

fetch(`${backendURL}/top-artists`)
  .then(response => response.json())
  .then(names => {
    artists = names;
  })
  .catch(error => {
    console.error('Error fetching the artists:', error); // The line keeps asking for the other things
  });
