// Between the artists, the queue line does these acts to get people's attention, in this order.
const acts = [flipLine, walkCat, beatLine, runLights, walkCapital];
const rainbow = ['#e00000', '#e87000', '#c79a00', '#009a2b', '#0066ff', '#5b2ee0', '#c000c0'];

// Each letter has its own element, so that the acts can change them one by one
function splitLetters(text) {
  return [...text].map(letter => {
    const element = document.createElement('span');
    element.className = 'letter';
    element.textContent = letter;
    return element;
  });
}

for (const words of queueLine.querySelectorAll('.if-listening, .if-not-listening')) {
  words.replaceChildren(...splitLetters(words.textContent));
}

// Only the ones that are showing
function getLetters() {
  return [...queueLine.querySelectorAll(':not([hidden]) > .letter')];
}

async function startShow() {
  let nextAct = 0;

  while (true) {
    await wait(artistTime);
    showNextArtist();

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

// A capital letter walks through the line and leaves a rainbow behind
async function walkCapital() {
  const lineLength = getLetters().length;
  for (let position = 0; position < lineLength && !isBusy(); position++) {
    capitalize(position, 1, rainbow);
    await wait(70);
  }

  capitalize(0, 0);
  showNextArtist();
}

// Turns some letters of the line into capitals, and all the others back to normal.
// Spotify asks to keep the artists' names as they are, so those only change colors.
function capitalize(start, count, colors) {
  const letters = getLetters();
  // Also goes through the hidden ones, in case the words change in the middle of an act
  queueLine.querySelectorAll('.letter').forEach(letter => {
    const i = letters.indexOf(letter);
    const isCapital = i >= Math.max(0, start) && i < start + count;
    if (!isCapital && letter.style.color) {
      letter.animate({ color: [letter.style.color, 'black'] }, 800); // The color fades away
    }

    letter.style.color = isCapital && colors ? colors[i % colors.length] : '';
    letter.style.textTransform = isCapital && !queueWord.contains(letter) ? 'uppercase' : '';
  });
}

// Tells how big the line can get. On phones, it stops at the edges of the screen.
function getBigSize() {
  const letters = getLetters();
  const lineWidth = letters[0].getBoundingClientRect().width * letters.length;
  return Math.min(1.6, queueLine.parentElement.offsetWidth / lineWidth);
}

// The line flips over and grows, with another artist and all the colors, and lands in black again
async function flipLine() {
  showNextArtist();
  const size = getBigSize();

  const timing = { duration: 1800, easing: 'ease-in-out' };
  queueLine.animate({ color: ['black', ...rainbow, 'black'] }, timing);

  const view = 'perspective(400px)'; // Makes the letters look closer while they turn
  const flip = queueLine.animate([
    { transform: `${view} rotateX(0) scale(1)`, offset: 0 },
    { transform: `${view} rotateX(360deg) scale(${size})`, offset: 0.45 },
    { transform: `${view} rotateX(360deg) scale(${size})`, offset: 0.75 },
    { transform: `${view} rotateX(360deg) scale(1)`, offset: 1 },
  ], timing);
  await flip.finished;
}

// The line beats twice like a heart, with a small beat and a big one, while a rainbow runs
// through the letters. It also brings another artist and lands in black again.
async function beatLine() {
  showNextArtist();
  const bigSize = getBigSize();
  const smallSize = 1 + (bigSize - 1) / 2;
  const duration = 1200;

  getLetters().forEach((letter, i) => {
    const colors = rainbow.map((_, step) => rainbow[(i + step) % rainbow.length]);
    letter.animate({ color: ['black', ...colors, 'black'] }, 2 * duration);
  });

  const beat = {
    transform: [1, smallSize, 1, bigSize, 1].map(size => `scale(${size})`),
    offset: [0, 0.15, 0.3, 0.5, 1],
    easing: 'ease-in-out',
  };
  await queueLine.animate(beat, { duration, iterations: 2 }).finished;
}

// Chuvi walks on top of the line, and the letters under him turn into capitals and into
// a rainbow. He comes in from the left, sits for a while in the middle and leaves on the right.
async function walkCat() {
  const lineLength = getLetters().length;
  const catLength = 7;
  const middle = Math.floor((lineLength - catLength) / 2);

  for (let position = 1 - catLength; position < lineLength && !isBusy(); position++) {
    drawCat(position % 2 ? '~(=^.^)' : '-(=^.^)', position, lineLength);
    capitalize(position, catLength, rainbow);
    await wait(130);

    if (position === middle) {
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

// Draws up to four rows of ASCII art. The line sits on the two in the middle.
function drawArt(text) {
  const queueArt = document.getElementById('queue-art');
  queueArt.style.lineHeight = `${queueLine.offsetHeight / 4}px`;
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
  const bulbsAcross = Math.max(19, Math.ceil(getLetters().length / 2) + 2); // Long names need a wider sign
  const columns = [...Array(bulbsAcross).keys()];
  const space = ' '.repeat(2 * bulbsAcross - 3);

  // One in three bulbs is lit. They are counted clockwise from the top left, or backwards from
  // there. Each step lights the next one: going two back is the same as going one forward.
  const drawBulb = bulb => (bulb + 2 * step) % 3 === 0 ? '*' : '.';

  drawArt([
    columns.map(i => drawBulb(i)).join(' '),
    drawBulb(-1) + space + drawBulb(bulbsAcross),
    drawBulb(-2) + space + drawBulb(bulbsAcross + 1),
    columns.map(i => drawBulb(-3 - i)).join(' '),
  ].join('\n'));
}
