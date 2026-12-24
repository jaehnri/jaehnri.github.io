// Every few artists, the queue line does one of these acts to get people's attention.
const acts = [walkCapital, flipLine, walkCat, runLights];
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

// Chuvi walks on top of the line, and the letters under him turn into capitals.
// He comes in from the left, sits for a while in the middle and leaves on the right.
async function walkCat() {
  const lineLength = queueLine.textContent.length;
  const catLength = 7;
  const middle = Math.floor((lineLength - catLength) / 2);

  for (let position = 1 - catLength; position < lineLength && !isBusy(); position++) {
    drawCat(position % 2 ? '~(=^.^)' : '-(=^.^)', position, lineLength);
    capitalize(position, catLength);
    await wait(130);

    if (position === middle) {
      capitalize(0, 0);
      drawCat('(=^.^=)', position, lineLength);
      await wait(600);
      drawCat('(=-.-=)', position, lineLength); // Blinks
      await wait(150);
      drawCat('(=^.^=)', position, lineLength);
      await wait(450);
    }
  }

  drawArt('');
  capitalize(0, 0);
  showNextArtist();
}

function drawCat(cat, position, lineLength) {
  const visiblePart = cat.slice(Math.max(0, -position)); // While he comes in, only his head
  drawArt(visiblePart.padStart(position + cat.length).padEnd(lineLength).slice(0, lineLength));
}

// Draws up to three rows of ASCII art. The line sits on the second one.
function drawArt(text) {
  const queueArt = document.getElementById('queue-art');
  queueArt.style.lineHeight = `${queueLine.offsetHeight / 3}px`;
  queueArt.textContent = text;
}

// Light bulbs run around the line, like in the sign of an old cinema
async function runLights() {
  for (let step = 0; step < 32 && !isBusy(); step++) {
    if (step % 8 === 0) {
      showNextArtist();
    }

    drawLights(step);
    await wait(160);
  }

  drawArt('');
}

function drawLights(step) {
  // Some names need a wider sign, and small phones a narrower one
  const bulbsAcross = Math.max(innerWidth < 350 ? 17 : 20, Math.ceil(queueLine.textContent.length / 2) + 2);
  const columns = [...Array(bulbsAcross).keys()];

  // One in three bulbs is lit. They are counted clockwise from the top left, and each step
  // lights the next one: going two back is the same as going one forward.
  const drawBulb = bulb => (bulb + 2 * step) % 3 === 0 ? '*' : '.';

  const top = columns.map(i => drawBulb(i)).join(' ');
  const sides = drawBulb(2 * bulbsAcross + 1) + ' '.repeat(2 * bulbsAcross - 3) + drawBulb(bulbsAcross);
  const bottom = columns.map(i => drawBulb(2 * bulbsAcross - i)).join(' ');
  drawArt(`${top}\n${sides}\n${bottom}`);
}
