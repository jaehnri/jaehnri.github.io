// Lets visitors put a song in my queue while I'm listening to something.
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
  const isListening = Boolean(currentTrackData && currentTrackData.is_playing);
  queueLine.hidden = !isListening || !queueForm.hidden;

  if (isListening && currentTrackData.picked_by_visitor && myPicks.has(currentTrackData.url)) {
    document.getElementById('explanation').textContent = 'Now listening, picked by you!! \\o/';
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
  document.getElementById('now-playing').scrollIntoView();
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
      queueResults.textContent = "oh no, the search isn't working right now :(";
    });
}

function showSongs(songs) {
  if (songs.length === 0) {
    queueResults.textContent = 'no songs found :( try another one?';
    return;
  }

  const buttons = songs.map(song => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'queue-song';
    button.textContent = `${song.artist} - ${song.song}`;
    button.addEventListener('click', () => addSong(song));
    button.addEventListener('focus', () => markSong(button));
    // Not mouseenter, which also happens when a song shows up under a mouse that isn't moving
    button.addEventListener('mousemove', () => markSong(button));
    return button;
  });

  queueResults.replaceChildren(...buttons);
  markSong(buttons[0]);
}

function getMarkedSong() {
  return queueResults.querySelector('.marked');
}

function markSong(button) {
  getMarkedSong()?.classList.remove('marked');
  button?.classList.add('marked');
}

function addSong(song) {
  closeQueueForm();
  queueAnswer.textContent = `putting "${song.song}" in my queue...`;

  // A plain body, so that the browser doesn't have to ask the backend for permission first
  fetch(`${backendURL}/queue`, { method: 'POST', body: JSON.stringify({ id: song.id }) })
    .then(response => response.json())
    .then(({ queued }) => {
      myPicks.add(song.url);
      queueAnswer.textContent = queued
        ? `yay!! "${song.song}" is in my queue. you made my day! :D`
        : `thank you!! i can't play it right now, but i saved "${song.song}" for later <3`;
      queueWish.textContent = 'one more? :)';
    })
    .catch(error => {
      console.error('Error adding the song:', error);
      queueAnswer.textContent = `oh no, i couldn't add "${song.song}" :( maybe try again later?`;
    });
}

queueLine.addEventListener('click', openQueueForm);
document.getElementById('queue-close').addEventListener('click', closeQueueForm);

queueSearch.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(searchSongs, 300);
});

// Enter picks the marked song and the arrows move the mark
queueForm.addEventListener('submit', event => {
  event.preventDefault();
  getMarkedSong()?.click();
});

queueSearch.addEventListener('keydown', event => {
  const marked = getMarkedSong();
  if (event.key === 'Escape') {
    closeQueueForm();
  } else if (event.key === 'ArrowDown' && marked) {
    event.preventDefault();
    markSong(marked.nextElementSibling || marked);
  } else if (event.key === 'ArrowUp' && marked) {
    event.preventDefault();
    markSong(marked.previousElementSibling || marked);
  }
});

document.addEventListener('now-playing', updateQueueLine);
updateQueueLine();
