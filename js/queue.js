// Lets visitors put a song in my queue, or recommend one when I'm not listening to anything.
const backendURL = 'https://website-backend-925461270715.us-central1.run.app';

const queueAnswer = document.getElementById('queue-answer');
const queueLine = document.getElementById('queue-line');
const queueWish = document.getElementById('queue-wish');
const queueForm = document.getElementById('queue-form');
const queueSearch = document.getElementById('queue-search');
const queueResults = document.getElementById('queue-results');

const myPicks = new Set(); // Links of the songs that this visitor picked
let searchTimeout; // To prevent a search for every letter

function updateQueueLine() {
  queueLine.hidden = !queueForm.hidden;

  if (currentTrackData?.is_playing && currentTrackData.picked_by_visitor && myPicks.has(currentTrackData.url)) {
    document.getElementById('explanation').textContent = translate('Now listening, picked by you!!', 'Ouvindo agora, dica sua!!');
    queueAnswer.textContent = '';
  }
}

function openQueueForm() {
  queueAnswer.textContent = '';
  queueResults.replaceChildren();
  queueForm.hidden = false;
  updateQueueLine();

  // Small screens have no room for the results otherwise, even more with a keyboard on the screen
  queueSearch.focus({ preventScroll: true });
  queueForm.scrollIntoView();
}

function closeQueueForm() {
  clearTimeout(searchTimeout);
  queueForm.reset();
  queueForm.hidden = true;
  updateQueueLine();
}

function searchSongs() {
  const query = queueSearch.value.trim();
  if (!query) {
    queueResults.replaceChildren();
    return;
  }

  fetch(`${backendURL}/search?q=${encodeURIComponent(query)}`)
    .then(response => response.json())
    .then(songs => {
      // An old search can arrive after a newer one
      if (query === queueSearch.value.trim()) {
        showSongs(songs);
      }
    })
    .catch(error => {
      console.error('Error searching for songs:', error);
      queueResults.textContent = translate("oh no, the search isn't working right now :(", 'ah não, a busca não tá funcionando agora :(');
    });
}

function showSongs(songs) {
  if (songs.length === 0) {
    queueResults.textContent = translate('no songs found :( try another one?', 'não achei nada :( tenta outra?');
    return;
  }

  const rows = songs.map(song => {
    const row = document.createElement('div');
    row.className = 'queue-row';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'queue-song';
    button.textContent = `${song.artist} - ${song.song}`;
    button.addEventListener('click', () => addSong(song));
    button.addEventListener('focus', () => markSong(button));
    // Not mouseenter, which also happens when a song shows up under a mouse that isn't moving
    button.addEventListener('mousemove', () => markSong(button));

    row.append(button, createSongLink(song.url, song.is_album ? '◎' : '♪')); // Albums have a vinyl
    return row;
  });

  queueResults.replaceChildren(...rows);
  markSong(queueResults.querySelector('.queue-song'));
}

function getMarkedSong() {
  return queueResults.querySelector('.marked');
}

function markSong(button) {
  getMarkedSong()?.classList.remove('marked');
  button?.classList.add('marked');
}

// Moves the mark up or down, until the first or the last song
function moveMark(step) {
  const buttons = [...queueResults.querySelectorAll('.queue-song')];
  const next = buttons[buttons.indexOf(getMarkedSong()) + step];
  if (next) {
    markSong(next);
  }
}

function addSong(song) {
  closeQueueForm();
  queueAnswer.textContent = translate(`adding "${song.song}"...`, `mandando "${song.song}"...`);

  const path = song.is_album ? 'albums' : 'queue'; // Only songs can be queued. Albums go to my e-mail.
  // A plain body, so that the browser doesn't have to ask the backend for permission first
  fetch(`${backendURL}/${path}`, { method: 'POST', body: JSON.stringify({ id: song.id }) })
    .then(response => response.json())
    .then(({ queued }) => {
      myPicks.add(song.url);
      // Every song goes to my playlist, so nothing gets lost if it can't be queued
      queueAnswer.textContent = translate(
        `"${song.song}" is ${queued ? 'queued' : 'saved for later'}. you made my day :)))`,
        `"${song.song}" tá na minha ${queued ? 'fila' : 'lista'}. você alegrou meu dia :)))`,
      );
      if (queueWish) { // Only the home page has it
        queueWish.textContent = translate('one more? :)', 'mais uma? :)');
      }
    })
    .catch(error => {
      console.error('Error adding the song:', error);
      queueAnswer.textContent = translate(
        `oh no, i couldn't add "${song.song}" :( maybe try again later?`,
        `ah não, não consegui adicionar "${song.song}" :( tenta de novo mais tarde?`,
      );
    });
}

queueSearch.placeholder = translate('a song or an album', 'uma música ou um álbum');
queueLine.addEventListener('click', openQueueForm);
document.getElementById('queue-close').addEventListener('click', closeQueueForm);

queueSearch.addEventListener('input', () => {
  markSong(null); // So that Enter doesn't pick a song from the old search
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(searchSongs, 300);
});

// Enter picks the marked song and the arrows move the mark
queueForm.addEventListener('submit', event => {
  event.preventDefault();
  getMarkedSong()?.click();
});

queueSearch.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeQueueForm();
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveMark(1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveMark(-1);
  }
});

document.addEventListener('now-playing', updateQueueLine);
updateQueueLine();
