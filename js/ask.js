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
  askReaders.textContent = isSecret
    ? translate("it's a secret, only i can read it", 'é segredo, só eu posso ler')
    : translate('if i answer it, everyone can read it', 'se eu responder, todo mundo pode ler');
  askSecret.textContent = isSecret
    ? translate('make it public', 'deixar público')
    : translate('make it a secret', 'deixar secreto');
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
    askAnswer.textContent = translate('the page is blank! write something first :)', 'a página tá em branco! escreve alguma coisa antes :)');
    return;
  }

  askForm.hidden = true; // So that nobody sends it twice
  askAnswer.textContent = translate('sending...', 'mandando...');
  const question = { text: askText.value, name: document.getElementById('ask-name').value, is_secret: isSecret };

  try {
    // A plain body, so that the browser doesn't have to ask the backend for permission first
    const response = await fetch(`${journalURL}/questions`, { method: 'POST', body: JSON.stringify(question) });
    if (!response.ok) {
      throw new Error(`the backend returned ${response.status}`);
    }

    closeAskForm();
    askLine.replaceChildren(...splitLetters(translate('say or ask something else? :)', 'mais alguma coisa? :)')));
    askAnswer.textContent = isSecret
      ? translate('thank you!! your secret is safe with me', 'obrigado!! seu segredo tá bem guardado comigo')
      : translate('thank you!! the answer will show up in my journal', 'obrigado!! a resposta vai aparecer no meu diário');
  } catch (error) {
    console.error('Error sending the question:', error);
    askForm.hidden = false;
    askAnswer.textContent = translate("oh no, i couldn't get it :( maybe try again?", 'ah não, não chegou aqui :( tenta de novo?');
  }
}

askLine.addEventListener('click', openAskForm);
askForm.addEventListener('submit', sendQuestion);
askSecret.addEventListener('click', () => setSecret(!isSecret));
document.getElementById('ask-close').addEventListener('click', closeAskForm);

askText.placeholder = translate('a question, a secret, or just hi :)', 'uma pergunta, um segredo, ou só um oi :)');
document.getElementById('ask-name').placeholder = translate('your name, if you want', 'seu nome, se quiser');
askLine.replaceChildren(...splitLetters(askLine.innerText));
