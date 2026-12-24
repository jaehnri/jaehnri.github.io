// Every few artists, the queue line does one of these acts to get people's attention.
const acts = [walkCapital, flipLine];
const artistsPerAct = 2;

async function startShow() {
  let nextAct = Math.floor(Math.random() * acts.length); // Each visit starts with a different one

  while (true) {
    for (let i = 0; i < artistsPerAct; i++) {
      await wait(artistTime);
      showNextArtist();
    }

    await wait(artistTime);
    if (!isBusy()) {
      await acts[nextAct]();
      nextAct = (nextAct + 1) % acts.length;
    }
  }
}

function wait(time) {
  return new Promise(resolve => setTimeout(resolve, time));
}

// The line keeps still while it's hidden, or while someone is about to click it
function isBusy() {
  return queueLine.hidden || queueLine.matches(':hover, :focus-visible');
}

// A capital letter walks through the line
async function walkCapital() {
  const lineLength = queueLine.textContent.length;
  for (let position = 0; position < lineLength && !isBusy(); position++) {
    capitalize(position, 1);
    await wait(70);
  }

  capitalize(0, 0);
  showNextArtist();
}

// Turns some letters of the line into capitals, and all the others into lowercase
function capitalize(start, count) {
  const texts = document.createTreeWalker(queueLine, NodeFilter.SHOW_TEXT);
  let position = 0;

  while (texts.nextNode()) {
    const letters = [...texts.currentNode.data.toLowerCase()].map(letter => {
      const isCapital = position >= start && position < start + count;
      position++;
      return isCapital ? letter.toUpperCase() : letter;
    });
    texts.currentNode.data = letters.join('');
  }
}

const lineColors = ['black', '#c00000', '#0000cc', '#007a00', '#8000a0']; // Easy to read on white
let lineColor = 0;

// The line flips over, grows and lands with another artist and in a new color
async function flipLine() {
  const oldColor = lineColors[lineColor];
  lineColor = (lineColor + 1) % lineColors.length;
  const newColor = lineColors[lineColor];
  queueLine.style.color = newColor;

  // On phones, the line grows until the edges of the screen
  const letterWidth = queueLine.offsetWidth / queueLine.textContent.length;
  showNextArtist();
  const lineWidth = letterWidth * queueLine.textContent.length;
  const size = Math.min(1.6, queueLine.parentElement.offsetWidth / lineWidth);

  const view = 'perspective(400px)'; // Makes the letters look closer while they turn
  const flip = queueLine.animate([
    { transform: `${view} rotateX(0) scale(1)`, color: oldColor, offset: 0 },
    { transform: `${view} rotateX(360deg) scale(${size})`, color: newColor, offset: 0.45 },
    { transform: `${view} rotateX(360deg) scale(${size})`, color: newColor, offset: 0.75 },
    { transform: `${view} rotateX(360deg) scale(1)`, color: newColor, offset: 1 },
  ], { duration: 1800, easing: 'ease-in-out' });
  await flip.finished;
}
