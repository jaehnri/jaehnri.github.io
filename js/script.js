let currentTrackData = null;
let progressBarInterval;
let fetchTimeout; // To prevent rapid refetches

const storageKey = 'now-playing';
const refreshInterval = 30000;

// Keeps the song while the tab is open, so the next page doesn't start empty.
function saveTrack(data) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ data, savedAt: Date.now() }));
  } catch (error) {
    console.error('Error saving the song:', error);
  }
}

// Gets the song that the previous page saved and moves it forward by the time that has passed.
function loadTrack() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (!saved) {
      return null;
    }

    const data = saved.data;
    const age = Date.now() - saved.savedAt;
    let ended = false;
    if (data.is_playing) {
      data.progress_ms = Math.min(data.progress_ms + age, data.song_duration_ms);
      ended = data.progress_ms === data.song_duration_ms;
    }

    return { data, isOld: ended || age > refreshInterval };
  } catch (error) {
    console.error('Error loading the song:', error);
    return null;
  }
}

function fetchNowPlaying() {
  // Clear any pending timeout to avoid redundant fetches
  clearTimeout(fetchTimeout);

  fetch('https://website-backend-925461270715.us-central1.run.app/now-playing')
    .then(response => response.json())
    .then(data => {
      saveTrack(data);
      showTrack(data);
    })
    .catch(error => {
      console.error('Error fetching now playing data:', error);
      clearInterval(progressBarInterval); // Stop updates on error
    });
}

function showTrack(data) {
  currentTrackData = data;
  updateProgressBar();

  // Clear any existing interval and start a new one for visual updates
  clearInterval(progressBarInterval);
  if (currentTrackData && currentTrackData.is_playing) {
    progressBarInterval = setInterval(incrementProgressBar, 500); // Update every 0.5 seconds
  }
}

function updateProgressBar() {
  const explanationDiv = document.getElementById('explanation');
  const progressBarDiv = document.getElementById('progress-bar');
  const songInfoDiv = document.getElementById('song-info');

  // Use 100 characters, or as many as fit on phones. They're about 0.6 times as wide as the font size.
  const characterWidth = 0.62 * parseFloat(getComputedStyle(progressBarDiv).fontSize);
  const pageWidth = document.getElementById('page-contents').clientWidth;
  const progressBarLength = Math.min(100, Math.floor(pageWidth / characterWidth) - 2);

  if (currentTrackData) {
    const progress = currentTrackData.progress_ms;
    const duration = currentTrackData.song_duration_ms;
    const artist = currentTrackData.artist;
    const song = currentTrackData.song;

    const playedRatio = progress / duration;
    const playedChars = Math.min(progressBarLength, Math.round(playedRatio * progressBarLength));
    const remainingChars = progressBarLength - playedChars;
    const progressBar = '='.repeat(playedChars) + '-'.repeat(remainingChars);

    if (currentTrackData.is_playing) {
      explanationDiv.textContent = currentTrackData.picked_by_visitor
        ? translate('Now listening, picked by a friend! :)', 'Ouvindo agora, dica de um amigo! :)')
        : translate('Now listening:', 'Ouvindo agora:');
    } else {
      explanationDiv.textContent = translate('Last played:', 'A última foi:');
    }

    progressBarDiv.textContent = `[${progressBar}]`;
    document.getElementById('now-playing').className = currentTrackData.is_playing ? 'playing' : 'stopped';

    // Only when the song changes. Replacing the link twice a second would lose clicks.
    if (songInfoDiv.querySelector('a')?.href !== currentTrackData.url) {
      songInfoDiv.replaceChildren(`${artist} - ${song} `, createSongLink(currentTrackData.url));
    }
  } else {
    explanationDiv.textContent = '';
    progressBarDiv.textContent = `[${'-'.repeat(progressBarLength)}]`;
    songInfoDiv.textContent = '';
  }

  document.dispatchEvent(new Event('now-playing')); // queue.js needs to know what's playing
}

// Every song comes with a little note that opens it, because Spotify asks for a link:
// https://developer.spotify.com/policy
function createSongLink(url, icon = '♪') {
  const link = document.createElement('a');
  link.className = 'song-link';
  link.hidden = !url;
  link.href = url;
  link.target = '_blank';
  link.textContent = icon;
  link.title = translate('listen on spotify', 'ouvir no spotify');
  return link;
}

function incrementProgressBar() {
  if (currentTrackData && currentTrackData.is_playing) {
    currentTrackData.progress_ms += 500; // Increment by 0.5 second (500 ms)
    updateProgressBar();
    if (currentTrackData.progress_ms >= currentTrackData.song_duration_ms) {
      // Song has likely ended, immediately call the server
      clearInterval(progressBarInterval);
      // Add a small delay to avoid potential rapid-fire requests if the backend is slow to update
      fetchTimeout = setTimeout(fetchNowPlaying, 500);
    }
  }
}

document.getElementById('spotify').title = translate(
  'thank you spotify for the api (they made me say it)',
  'obrigado spotify pela api (eles me obrigaram a dizer isso)',
);

// Start with the song from the previous page, so it doesn't blink when changing pages. In the
// first page, start with an empty bar.
const savedTrack = loadTrack();
showTrack(savedTrack ? savedTrack.data : null);

// Fetch the data initially, unless the previous page has just done it
if (!savedTrack || savedTrack.isOld) {
  fetchNowPlaying();
}

// Fetch the data every 30 seconds as a fallback/regular update
setInterval(fetchNowPlaying, refreshInterval);
