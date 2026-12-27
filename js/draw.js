// Lets visitors draw something for me. I have to approve it before it shows up in the journal.
const drawLine = document.getElementById('draw-line');
const drawForm = document.getElementById('draw-form');
const drawPaper = document.getElementById('draw-paper');
const drawAnswer = document.getElementById('draw-answer');

const pen = drawPaper.getContext('2d');
pen.lineCap = 'round';
pen.lineWidth = 6;

let isBlank = true;
let lineEnd = null; // Where the line ends, or null if nobody is drawing
let lastPosition; // Where the pointer was

// The paper always has 512x512 pixels, no matter how big it looks on the screen
function getPosition(event) {
  const scale = drawPaper.width / drawPaper.clientWidth;
  return { x: event.offsetX * scale, y: event.offsetY * scale };
}

function startLine(event) {
  // Only the left button or the first finger
  if (event.button !== 0 || !event.isPrimary) {
    return;
  }

  drawPaper.setPointerCapture(event.pointerId); // The line can leave the paper and come back
  lineEnd = lastPosition = getPosition(event);
  isBlank = false;
  drawAnswer.textContent = '';

  // A line without length doesn't show up, so a dot is a circle
  pen.beginPath();
  pen.arc(lineEnd.x, lineEnd.y, pen.lineWidth / 2, 0, 2 * Math.PI);
  pen.fill();
}

// Going only halfway to the pointer makes the corners round
function continueLine(event) {
  if (!lineEnd || !event.isPrimary) {
    return;
  }

  const position = getPosition(event);
  drawCurve({ x: (lastPosition.x + position.x) / 2, y: (lastPosition.y + position.y) / 2 });
  lastPosition = position;
}

function finishLine(event) {
  if (!lineEnd || !event.isPrimary) {
    return;
  }

  drawCurve(lastPosition);
  lineEnd = null;
}

function drawCurve(end) {
  pen.beginPath();
  pen.moveTo(lineEnd.x, lineEnd.y);
  pen.quadraticCurveTo(lastPosition.x, lastPosition.y, end.x, end.y);
  pen.stroke();
  lineEnd = end;
}

function startOver() {
  // A transparent paper would hide the black lines in e-mails with a dark background
  pen.fillStyle = 'white';
  pen.fillRect(0, 0, drawPaper.width, drawPaper.height);
  pen.fillStyle = 'black';
  isBlank = true;
  drawAnswer.textContent = '';
}

function openDrawForm() {
  startOver();
  drawLine.hidden = true;
  drawForm.hidden = false;
}

function closeDrawForm() {
  drawForm.reset();
  drawForm.hidden = true;
  drawLine.hidden = false;
  drawAnswer.textContent = '';
}

async function sendDrawing(event) {
  event.preventDefault();
  if (isBlank) {
    drawAnswer.textContent = translate('the paper is blank! draw something first :)', 'o papel tá em branco! desenha alguma coisa antes :)');
    return;
  }

  drawForm.hidden = true; // So that nobody sends it twice
  drawAnswer.textContent = translate('sending...', 'mandando...');
  const picture = drawPaper.toDataURL().split(',')[1]; // Only the base64 part
  const name = document.getElementById('draw-name').value;
  const message = document.getElementById('draw-message').value;

  try {
    // A plain body, so that the browser doesn't have to ask the backend for permission first
    const response = await fetch(`${journalURL}/drawings`, { method: 'POST', body: JSON.stringify({ picture, name, message }) });
    if (!response.ok) {
      throw new Error(`the backend returned ${response.status}`);
    }

    closeDrawForm();
    drawLine.replaceChildren(...splitLetters(translate('draw another one? :)', 'faz mais um? :)')));
    drawAnswer.textContent = translate(
      "thank you!! it'll show up in my journal after i see it",
      'obrigado!! vai aparecer no meu diário assim que eu olhar',
    );
  } catch (error) {
    console.error('Error sending the drawing:', error);
    drawForm.hidden = false;
    drawAnswer.textContent = translate(
      "oh no, i couldn't get your drawing :( maybe try again?",
      'ah não, seu desenho não chegou aqui :( tenta de novo?',
    );
  }
}

// Otherwise, phones take a quick line for a scroll and ignore the next tap
drawPaper.addEventListener('touchstart', event => event.preventDefault());

drawPaper.addEventListener('pointerdown', startLine);
drawPaper.addEventListener('pointermove', continueLine);
drawPaper.addEventListener('pointerup', finishLine);
drawPaper.addEventListener('pointercancel', finishLine);
drawLine.addEventListener('click', openDrawForm);
drawForm.addEventListener('submit', sendDrawing);
document.getElementById('draw-again').addEventListener('click', startOver);
document.getElementById('draw-close').addEventListener('click', closeDrawForm);

document.getElementById('draw-message').placeholder = translate('wanna say something too?', 'quer falar alguma coisa também?');
document.getElementById('draw-name').placeholder = translate('your name, if you want', 'seu nome, se quiser');
drawLine.replaceChildren(...splitLetters(drawLine.innerText));
if (!document.getElementById('queue')) {
  startShow(); // In acts.js. Pages with the queue start it in artists.js.
}
