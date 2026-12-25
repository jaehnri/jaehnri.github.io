// Where I write in the journal. Anyone can open this page, but the backend only accepts
// my Google accounts.
const login = document.getElementById('login');
const loginMessage = document.getElementById('login-message');
const editor = document.getElementById('editor');
const editorAnswer = document.getElementById('editor-answer');
const entryDate = document.getElementById('entry-date');
const entryTitle = document.getElementById('entry-title');
const entryText = document.getElementById('entry-text');
const entryPreview = document.getElementById('entry-preview');
const previewButton = document.getElementById('preview-button');
const pictureInput = document.getElementById('picture-input');
const journal = document.getElementById('journal');

const draftKey = 'draft';

let token; // Comes from Google and lasts for 1 hour
let currentEntry; // The one in the editor, as it was before I changed it

// Sends something that only I can do
async function send(method, path, body) {
  const response = await fetch(journalURL + path, {
    method,
    body,
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    showLogin('google forgot about me. can you log in again? the text is safe :)');
  }
  if (!response.ok) {
    throw new Error(`the backend returned ${response.status}`);
  }
  return response;
}

// Login

async function startLogin() {
  try {
    const response = await fetch(`${journalURL}/login`);
    const { client_id } = await response.json();

    // https://developers.google.com/identity/gsi/web/reference/js-reference
    google.accounts.id.initialize({ client_id, callback: finishLogin, auto_select: true });
    google.accounts.id.renderButton(document.getElementById('login-button'), {});
    showLogin('this page is only for me :)');
  } catch (error) {
    console.error('Error starting the login:', error);
    loginMessage.textContent = "oh no, the login isn't working right now :(";
  }
}

function showLogin(message) {
  loginMessage.textContent = message;
  login.hidden = false;
  google.accounts.id.prompt(); // Logs in without a click, if I did it before
}

async function finishLogin({ credential }) {
  token = credential;

  const response = await fetch(`${journalURL}/author`, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) {
    loginMessage.textContent = 'sorry, only joão can write here :)';
    return;
  }

  login.hidden = true;
  if (editor.hidden) {
    editor.hidden = false;
    openEntry(loadDraft() || newEntry());
    showEntries();
  }
}

// Editor

function newEntry() {
  return { id: crypto.randomUUID(), date: getDate(new Date()), text: '' };
}

// Returns a date like 2026-12-21. toISOString() isn't enough, because it uses UTC, where
// it's already tomorrow when it's night in Brazil.
function getDate(time) {
  const month = String(time.getMonth() + 1).padStart(2, '0');
  const day = String(time.getDate()).padStart(2, '0');
  return `${time.getFullYear()}-${month}-${day}`;
}

function openEntry(entry) {
  currentEntry = entry;
  entryDate.value = entry.date;
  entryTitle.value = entry.title || '';
  entryText.value = entry.text;
  entryText.style.height = 'auto';
  showPreview(false);
}

function getEntry() {
  return { ...currentEntry, date: entryDate.value, title: entryTitle.value.trim(), text: entryText.value.trim() };
}

function closeEntry() {
  localStorage.removeItem(draftKey);
  openEntry(newEntry());
}

// The draft survives if I close the page by accident
function loadDraft() {
  return JSON.parse(localStorage.getItem(draftKey));
}

function showPreview(isPreview) {
  entryPreview.replaceChildren(...createParagraphs(entryText.value.trim()));
  entryPreview.hidden = !isPreview;
  entryText.hidden = isPreview;
  previewButton.textContent = isPreview ? 'keep writing' : 'preview';
  growText();
}

// Makes the box as tall as the text. It doesn't shrink while I write, because that would
// make the page jump.
function growText() {
  entryText.style.height = `${entryText.scrollHeight}px`;
}

// Puts a picture in a paragraph of its own, where the cursor is
function insertPicture(name) {
  const before = entryText.value.slice(0, entryText.selectionStart).trimEnd();
  const after = entryText.value.slice(entryText.selectionEnd).trimStart();
  const untilPicture = [before, `![](${name})`].filter(Boolean).join('\n\n');

  entryText.value = [untilPicture, after].filter(Boolean).join('\n\n');
  entryText.setSelectionRange(untilPicture.length, untilPicture.length); // The next one goes after it
  editor.dispatchEvent(new Event('input'));
  showPreview(!entryPreview.hidden);
}

editor.addEventListener('input', () => {
  localStorage.setItem(draftKey, JSON.stringify(getEntry()));
  editorAnswer.textContent = '';
  growText();
});

document.getElementById('publish-button').addEventListener('click', async () => {
  // Tells me what's missing
  if (!entryDate.reportValidity() || !entryText.reportValidity()) {
    return;
  }

  const entry = getEntry();
  editorAnswer.textContent = 'publishing...';

  try {
    await send('PUT', `/${entry.id}`, JSON.stringify(entry));
    closeEntry();
    editorAnswer.textContent = "it's in the journal :)";
    showEntries();
  } catch (error) {
    console.error('Error publishing:', error);
    editorAnswer.textContent = "oh no, i couldn't publish it :( the text is still here, maybe try again?";
  }
});

previewButton.addEventListener('click', () => showPreview(entryPreview.hidden));

document.getElementById('cancel-button').addEventListener('click', () => {
  if (!entryText.value || confirm('forget what you wrote?')) {
    closeEntry();
    editorAnswer.textContent = '';
  }
});

document.getElementById('picture-button').addEventListener('click', () => pictureInput.click());

pictureInput.addEventListener('change', async () => {
  editorAnswer.textContent = 'sending the picture...';
  try {
    const response = await send('POST', '/pictures', await shrinkPicture(pictureInput.files[0]));
    const { name } = await response.json();
    insertPicture(name);
  } catch (error) {
    console.error('Error sending the picture:', error);
    editorAnswer.textContent = "oh no, i couldn't send this picture :( maybe try another one?";
  }
  pictureInput.value = ''; // So that choosing the same picture again works
});

window.addEventListener('resize', growText);

// Published entries

async function showEntries() {
  try {
    const response = await fetch(journalURL);
    const entries = await response.json();
    journal.replaceChildren(...entries.map(entry => createEntryWithButtons(entry,
      createButton('edit', () => editEntry(entry)),
      createButton('delete', () => deleteEntry(entry)),
    )));
  } catch (error) {
    console.error('Error fetching the journal:', error);
    journal.textContent = "oh no, i can't find the journal right now :(";
  }
}

function createEntryWithButtons(entry, ...buttons) {
  const row = document.createElement('div');
  row.className = 'buttons';
  row.append(...buttons);

  const article = createEntry(entry);
  article.append(row);
  return article;
}

function createButton(text, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
}

function editEntry(entry) {
  if (loadDraft() && !confirm('forget what you were writing?')) {
    return;
  }

  localStorage.removeItem(draftKey);
  openEntry(entry);
  editorAnswer.textContent = '';
  editor.scrollIntoView();
}

async function deleteEntry(entry) {
  if (!confirm('delete this entry forever?')) {
    return;
  }

  try {
    await send('DELETE', `/${entry.id}`);
    showEntries();
  } catch (error) {
    console.error('Error deleting:', error);
    alert("oh no, i couldn't delete it :(");
  }
}

startLogin();
