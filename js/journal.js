// Shows the journal. It starts with the entries from the last visit in this tab, so that
// they don't blink when changing pages.
const journal = document.getElementById('journal');

function showEntries(text) {
  const entries = bundleDrawings(JSON.parse(text));
  if (entries.length === 0) {
    journal.textContent = translate('nothing here yet, but come back soon :)', 'nada por aqui ainda, mas volta logo :)');
  } else {
    journal.replaceChildren(...entries.map((entry, i) => createEntry(entry, entries[i - 1])));
  }
}

function saveEntries(text) {
  try {
    sessionStorage.setItem('journal', text);
  } catch (error) {
    console.error('Error saving the journal:', error);
  }
}

function loadEntries() {
  try {
    return sessionStorage.getItem('journal');
  } catch (error) {
    console.error('Error loading the journal:', error);
    return null;
  }
}

const savedEntries = loadEntries();
if (savedEntries) {
  showEntries(savedEntries);
}

fetch(journalURL)
  .then(response => {
    if (!response.ok) {
      throw new Error(`the backend returned ${response.status}`);
    }
    return response.text();
  })
  .then(text => {
    if (text !== savedEntries) {
      saveEntries(text);
      showEntries(text);
    }
  })
  .catch(error => {
    console.error('Error fetching the journal:', error);
    if (!savedEntries) {
      journal.textContent = translate(
        "oh no, i can't find my journal right now :( maybe try again later?",
        'ah não, não tô achando meu diário :( tenta de novo mais tarde?',
      );
    }
  });
