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
const waiting = document.getElementById('waiting');
const journal = document.getElementById('journal');

const draftKey = 'draft';
const tokenKey = 'token';

let token = localStorage.getItem(tokenKey); // Lasts for 30 days
let currentEntry; // The one in the editor, as it was before I changed it

// Sends something that only I can do
async function send(method, path, body) {
  const response = await fetch(journalURL + path, {
    method,
    body,
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    startLogin("it's been a while! can you log in again? the text is safe :)");
  }
  if (!response.ok) {
    throw new Error(`the backend returned ${response.status}`);
  }
  return response;
}

// Login

async function startLogin(message) {
  login.hidden = false;
  try {
    const response = await fetch(`${journalURL}/login`);
    const { client_id } = await response.json();

    // https://developers.google.com/identity/gsi/web/reference/js-reference
    google.accounts.id.initialize({ client_id, callback: finishLogin, auto_select: true });
    google.accounts.id.renderButton(document.getElementById('login-button'), {});
    google.accounts.id.prompt(); // Logs in without a click, if I did it before
    loginMessage.textContent = message;
  } catch (error) {
    console.error('Error starting the login:', error);
    loginMessage.textContent = "oh no, the login isn't working right now :(";
  }
}

// The token from Google only lasts for 1 hour, so the backend exchanges it for another one
async function finishLogin({ credential }) {
  try {
    const response = await fetch(`${journalURL}/login`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${credential}` },
    });
    if (response.status === 403) {
      loginMessage.textContent = 'sorry, only joão can write here :)';
      return;
    }
    if (!response.ok) {
      throw new Error(`the backend returned ${response.status}`);
    }
    const answer = await response.json();
    token = answer.token;
  } catch (error) {
    console.error('Error finishing the login:', error);
    loginMessage.textContent = "oh no, the login isn't working right now :(";
    return;
  }

  localStorage.setItem(tokenKey, token);
  login.hidden = true;
  showPage();
}

function showPage() {
  // The button in my e-mails opens this page with the ID of a drawing after the #
  if (location.hash) {
    approveFromEmail(location.hash.slice(1));
    return;
  }

  if (editor.hidden) {
    showEditor();
  }
  showWaiting();
}

function showEditor() {
  editor.hidden = false;
  openEntry(loadDraft() || newEntry());
  showEntries();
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
  entryText.required = !entry.drawing;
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
  entryPreview.querySelectorAll('img').forEach((image, index) => {
    image.closest('a').addEventListener('click', () => showCaptionBox(image, index));
    const picture = image.closest('figure');
    if (picture) { // Groups don't have subtitles and sizes
      addPictureOptions(picture, index);
    }
  });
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

// Puts pictures or a quote in a paragraph of their own, where the cursor is. The cursor goes
// to the next paragraph.
function insertParagraph(text) {
  const before = entryText.value.slice(0, entryText.selectionStart).trimEnd();
  const after = entryText.value.slice(entryText.selectionEnd).trimStart();
  const untilCursor = [before, text].filter(Boolean).join('\n\n') + '\n\n';

  entryText.value = untilCursor + after;
  entryText.setSelectionRange(untilCursor.length, untilCursor.length);
  editor.dispatchEvent(new Event('input'));
  showPreview(!entryPreview.hidden);
}

// In the preview, I can write the subtitle of a picture and choose its size right below it
function addPictureOptions(picture, index) {
  const caption = picture.querySelector('figcaption');

  const subtitle = document.createElement('input');
  subtitle.placeholder = 'a subtitle, if you want';
  subtitle.value = caption.textContent;
  subtitle.addEventListener('input', () => changePicture(index, { subtitle: subtitle.value }));
  caption.replaceChildren(subtitle);

  const sizes = document.createElement('div');
  sizes.className = 'buttons';
  sizes.append(...['small', 'medium', 'large'].map(size => createButton(size, () => {
    picture.className = size;
    changePicture(index, { size });
  })));
  picture.append(sizes);
}

// Clicking a picture in the preview opens it, and I can write its caption right there
function showCaptionBox(image, index) {
  const box = document.createElement('textarea');
  box.rows = 4;
  box.placeholder = 'a caption, if you want. people see it when they click the picture';
  box.value = image.dataset.caption;
  box.addEventListener('input', () => {
    image.dataset.caption = box.value;
    changePicture(index, { caption: box.value });
  });
  box.addEventListener('click', event => event.stopPropagation()); // Clicking anywhere else closes it
  box.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      openedPicture.close();
    }
  });

  openedPicture.querySelector('p').replaceChildren(box);
  box.focus();
}

// Changes the subtitle, the size or the caption of a picture in the text
function changePicture(index, changes) {
  const picture = [...entryText.value.matchAll(picturePattern)][index];
  const [marker, oldSubtitle, name, , , oldSize, oldCaption = ''] = picture;
  const { subtitle = oldSubtitle, size = oldSize, caption = oldCaption } = changes;
  const start = entryText.value.indexOf('!', picture.index); // The marker can start with spaces
  const end = start + marker.trim().length;

  const newSize = size ? ` ${size}` : '';
  const newCaption = caption.trim().replace(/[\n}]/g, ' '); // Those would break the marker
  const newMarker = `![${subtitle.trim()}](${name}${newSize})` + (newCaption && `{${newCaption}}`);

  // The cursor goes to the end of it, so that the next picture that I add goes after this one
  entryText.setRangeText(newMarker, start, end, 'end');
  editor.dispatchEvent(new Event('input')); // Saves the draft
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

  const { answers = [], ...entry } = getEntry();
  editorAnswer.textContent = 'publishing...';

  try {
    await send('PUT', `/${entry.id}`, JSON.stringify(entry));
    for (const id of answers) {
      await send('DELETE', `/questions/${id}`);
    }
    closeEntry();
    editorAnswer.textContent = "it's in the journal :)";
    showEntries();
    showWaiting();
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
  const files = [...pictureInput.files];
  const names = [];
  try {
    for (const file of files) {
      editorAnswer.textContent = `sending ${names.length + 1} of ${files.length}...`;
      const response = await send('POST', '/pictures', await shrinkPicture(file));
      const { name } = await response.json();
      names.push(name);
    }

    insertParagraph(names.map(name => `![](${name})`).join('\n'));
    editorAnswer.textContent = names.length > 1
      ? "they're a group now :) an empty line separates them. in the preview, click one to write its caption"
      : 'in the preview, you can choose its size, write a subtitle, and click it to write a caption :)';
  } catch (error) {
    console.error('Error sending the pictures:', error);
    const failed = files[names.length].name;
    editorAnswer.textContent = `oh no, i couldn't send ${failed} :( maybe try without it?`;
  }
  pictureInput.value = ''; // So that choosing the same picture again works
});

window.addEventListener('resize', growText);

// Published entries

async function showEntries() {
  try {
    const response = await fetch(journalURL);
    const entries = await response.json();
    journal.replaceChildren(...entries.map((entry, i) => addButtons(createEntry(entry, entries[i - 1]),
      createButton('edit', () => editEntry(entry)),
      createButton('delete', () => deleteEntry(entry)),
      createButton('post to stories', () => postToStories(entry)),
    )));
  } catch (error) {
    console.error('Error fetching the journal:', error);
    journal.textContent = "oh no, i can't find the journal right now :(";
  }
}

function addButtons(article, ...buttons) {
  const row = document.createElement('div');
  row.className = 'buttons';
  row.append(...buttons);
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

// Questions and drawings from visitors, which wait here until I answer or approve them

async function showWaiting() {
  try {
    const questions = await send('GET', '/questions');
    const drawings = await send('GET', '/drawings');
    waiting.replaceChildren(
      ...(await questions.json()).map(createQuestion),
      ...(await drawings.json()).map(createDrawing),
    );
  } catch (error) {
    console.error('Error fetching what visitors sent:', error);
    // If I'm not logged in, the page is already asking for it
    waiting.textContent = login.hidden ? "oh no, i can't find the questions and the drawings right now :(" : '';
  }
}

function createQuestion(question) {
  const { id, time, name, text, is_secret } = question;
  const title = `${name || 'someone'} ${is_secret ? 'told you a secret' : 'asked you something'}!!`;

  const buttons = [
    createButton('answer it', () => answerQuestion(question)),
    createButton('throw it away', () => throwAway(`/questions/${id}`)),
  ];
  return addButtons(
    createEntry({ date: getDate(new Date(time)), title, text }),
    ...(is_secret ? buttons.slice(1) : buttons), // Secrets can't be answered
  );
}

function createDrawing({ id, time, name, message, picture }) {
  return addButtons(
    createEntry({ date: getDate(new Date(time)), title: `${name || 'someone'} drew this for you!!`, text: message || '', drawing: picture }),
    createButton('put it in the journal', () => finish('POST', `/drawings/${id}/approve`)),
    createButton('throw it away', () => throwAway(`/drawings/${id}`)),
  );
}

// Quotes a question in the editor, and I write the answer below it. The draft remembers which
// questions it answers, because they only leave the list when I publish it.
function answerQuestion({ id, name, text }) {
  currentEntry = { ...currentEntry, answers: [...(currentEntry.answers || []), id] };
  const signedText = name ? `${name}: ${text}` : text;
  insertParagraph(signedText.replace(/^/gm, '> '));
  showPreview(false);
  entryText.focus({ preventScroll: true });
  editor.scrollIntoView();
}

function throwAway(path) {
  if (confirm('throw it away forever?')) {
    finish('DELETE', path);
  }
}

async function finish(method, path) {
  try {
    await send(method, path, JSON.stringify({ date: getDate(new Date()) }));
  } catch (error) {
    console.error('Error with something from a visitor:', error);
    alert("oh no, it didn't work :( maybe try again?");
  }
  showWaiting();
  showEntries();
}

// Puts a drawing in the journal and goes there, to show me how it looks
async function approveFromEmail(id) {
  waiting.textContent = 'putting it in the journal...';
  try {
    const response = await send('GET', '/drawings');
    const drawings = await response.json();
    if (drawings.some(drawing => drawing.id === id)) { // Otherwise, I already did it
      await send('POST', `/drawings/${id}/approve`, JSON.stringify({ date: getDate(new Date()) }));
    }
    location.replace('/journal/');
  } catch (error) {
    console.error('Error approving from an e-mail:', error);
    waiting.textContent = login.hidden ? "oh no, it didn't work :( maybe reload the page?" : '';
  }
}

if (token) {
  showPage(); // Also asks me to log in again if the token is too old
} else {
  startLogin('this page is only for me :)');
}
