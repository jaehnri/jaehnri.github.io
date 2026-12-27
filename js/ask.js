// Lets visitors say or ask something. I can answer it in the journal, unless it's a secret.
const askLine = document.getElementById('ask-line');
const askForm = document.getElementById('ask-form');
const askText = document.getElementById('ask-text');
const askReaders = document.getElementById('ask-readers');
const askSecret = document.getElementById('ask-secret');
const askAnswer = document.getElementById('ask-answer');

let isSecret;

function setSecret(value) {
  isSecret = value;
  askReaders.textContent = isSecret ? "it's a secret, only i can read it" : 'if i answer it, everyone can read it';
  askSecret.textContent = isSecret ? 'make it public' : 'make it a secret';
}

function openAskForm() {
  setSecret(false);
  askLine.hidden = true;
  askForm.hidden = false;
  askAnswer.textContent = '';
  askText.focus();
}

function closeAskForm() {
  askForm.reset();
  askForm.hidden = true;
  askLine.hidden = false;
  askAnswer.textContent = '';
}

async function sendQuestion(event) {
  event.preventDefault();
  if (!askText.value.trim()) {
    askAnswer.textContent = 'the page is blank! write something first :)';
    return;
  }

  askForm.hidden = true; // So that nobody sends it twice
  askAnswer.textContent = 'sending...';
  const question = { text: askText.value, name: document.getElementById('ask-name').value, is_secret: isSecret };

  try {
    // A plain body, so that the browser doesn't have to ask the backend for permission first
    const response = await fetch(`${journalURL}/questions`, { method: 'POST', body: JSON.stringify(question) });
    if (!response.ok) {
      throw new Error(`the backend returned ${response.status}`);
    }

    closeAskForm();
    askLine.replaceChildren(...splitLetters('say or ask something else? :)'));
    askAnswer.textContent = isSecret ? 'thank you!! your secret is safe with me' : 'thank you!! the answer will show up in my journal';
  } catch (error) {
    console.error('Error sending the question:', error);
    askForm.hidden = false;
    askAnswer.textContent = "oh no, i couldn't get it :( maybe try again?";
  }
}

askLine.addEventListener('click', openAskForm);
askForm.addEventListener('submit', sendQuestion);
askSecret.addEventListener('click', () => setSecret(!isSecret));
document.getElementById('ask-close').addEventListener('click', closeAskForm);

askLine.replaceChildren(...splitLetters(askLine.textContent));
