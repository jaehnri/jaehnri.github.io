// The lines that invite people to do something do these acts to get their attention, in this
// order. In pages with more than one line, they take turns.
const acts = [flipLine, walkCat, beatLine, runLights, walkCapital];
const rainbow = ['#e00000', '#e87000', '#c79a00', '#009a2b', '#0066ff', '#5b2ee0', '#c000c0'];
const pause = 1300; // Milliseconds. There are two pauses between the acts.

// The ones of the current act
let line = document.querySelector('.stage button');
let art = document.querySelector('.stage .art');

// Each letter has its own element, so that the acts can change them one by one
function splitLetters(text) {
  return [...text].map(letter => {
    const element = document.createElement('span');
    element.className = 'letter';
    element.textContent = letter;
    return element;
  });
}

// Only the ones that are showing
function getLetters() {
  return [...line.querySelectorAll(':not([hidden]) > .letter')];
}

// changeWords is for the home page, where the line asks for something new now and then
async function startShow(changeWords = () => {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  // The first act comes early and keeps the words, so that they're the first thing people see
  await wait(400);
  if (!isBusy()) {
    await acts[0](() => {});
    await wait(pause);
  }
  let nextAct = 1;

  while (true) {
    await wait(pause);
    changeWords();

    await wait(pause);
    pickLine(nextAct);
    if (!isBusy()) {
      await acts[nextAct](changeWords);
      nextAct = (nextAct + 1) % acts.length;
    }
  }
}

function wait(time) {
  return new Promise(resolve => setTimeout(resolve, time));
}

// The acts go from line to line
function pickLine(act) {
  const stages = document.querySelectorAll('.stage');
  const stage = stages[act % stages.length];
  line = stage.querySelector('button');
  art = stage.querySelector('.art');
}

// The lines keep still while a form is open, or while someone is about to click one of them
function isBusy() {
  return document.querySelector('.stage button:is([hidden], :hover, :focus-visible)') !== null;
}

// A capital letter walks through the line and leaves a rainbow behind
async function walkCapital(changeWords) {
  const lineLength = getLetters().length;
  for (let position = 0; position < lineLength && !isBusy(); position++) {
    capitalize(position, 1, rainbow);
    await wait(70);
  }

  capitalize(0, 0);
  changeWords();
}

// Turns some letters of the line into capitals, and all the others back to normal.
// Spotify asks to keep the artists' names as they are, so those only change colors.
function capitalize(start, count, colors) {
  const letters = getLetters();
  // Also goes through the hidden ones, in case the words change in the middle of an act
  line.querySelectorAll('.letter').forEach(letter => {
    const i = letters.indexOf(letter);
    const isCapital = i >= Math.max(0, start) && i < start + count;
    if (!isCapital && letter.style.color) {
      letter.animate({ color: [letter.style.color, 'black'] }, 800); // The color fades away
    }

    letter.style.color = isCapital && colors ? colors[i % colors.length] : '';
    letter.style.textTransform = isCapital && !letter.closest('#queue-word') ? 'uppercase' : '';
  });
}

// Tells how big the line can get. On phones, it stops at the edges of the screen.
function getBigSize() {
  const letters = getLetters();
  const lineWidth = letters[0].getBoundingClientRect().width * letters.length;
  return Math.min(1.6, line.parentElement.offsetWidth / lineWidth);
}

// The line flips over and grows, with new words and all the colors, and lands in black again
async function flipLine(changeWords) {
  changeWords();
  const size = getBigSize();

  const timing = { duration: 1800, easing: 'ease-in-out' };
  line.animate({ color: ['black', ...rainbow, 'black'] }, timing);

  const view = 'perspective(400px)'; // Makes the letters look closer while they turn
  const flip = line.animate([
    { transform: `${view} rotateX(0) scale(1)`, offset: 0 },
    { transform: `${view} rotateX(360deg) scale(${size})`, offset: 0.45 },
    { transform: `${view} rotateX(360deg) scale(${size})`, offset: 0.75 },
    { transform: `${view} rotateX(360deg) scale(1)`, offset: 1 },
  ], timing);
  await flip.finished;
}

// The line beats twice like a heart, with a small beat and a big one, while a rainbow runs
// through the letters. It also changes the words and lands in black again.
async function beatLine(changeWords) {
  changeWords();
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
  await line.animate(beat, { duration, iterations: 2 }).finished;
}

// Chuvi walks on top of the line, and the letters under him turn into capitals and into
// a rainbow. He comes in from the left, sits for a while in the middle and leaves on the right.
async function walkCat(changeWords) {
  document.body.classList.add('chuvi-is-walking'); // So he can't be sleeping on the song's bar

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
  document.body.classList.remove('chuvi-is-walking');
  capitalize(0, 0);
  changeWords();
}

function drawCat(cat, position, lineLength) {
  const visiblePart = cat.slice(Math.max(0, -position)); // While he comes in, only his head
  drawArt(visiblePart.padStart(position + cat.length).padEnd(lineLength).slice(0, lineLength));
}

// Draws ASCII art over the line, starting in the empty row above it
function drawArt(text) {
  art.style.lineHeight = `${line.offsetHeight / art.dataset.rows}px`;
  art.textContent = text;
}

// Light bulbs run around the line, like in the sign of an old cinema
async function runLights(changeWords) {
  for (let step = 0; step < 32 && !isBusy(); step++) {
    if (step % 8 === 0) {
      changeWords();
    }

    drawLights(step);
    await wait(160);
  }

  drawArt('');
}

function drawLights(step) {
  const rows = Number(art.dataset.rows);
  const bulbsAcross = Math.max(19, Math.ceil(getLetters().length / 2) + 2); // Long names need a wider sign
  const columns = [...Array(bulbsAcross).keys()];
  const space = ' '.repeat(2 * bulbsAcross - 3);

  // One in three bulbs is lit. They are counted clockwise from the top left, or backwards from
  // there. Each step lights the next one: going two back is the same as going one forward.
  const drawBulb = bulb => (bulb + 2 * step) % 3 === 0 ? '*' : '.';

  drawArt([
    columns.map(i => drawBulb(i)).join(' '),
    ...[...Array(rows - 2).keys()].map(i => drawBulb(-1 - i) + space + drawBulb(bulbsAcross + i)),
    columns.map(i => drawBulb(1 - rows - i)).join(' '),
  ].join('\n'));
}

// Writes more after the wish of the home page, letter by letter, and then deletes it
async function beg() {
  const wish = document.getElementById('queue-wish');
  const words = wish.innerText;
  const plea = translate(
    ' plsplspslpsl please pleeease. a song or album you like please!!',
    ' pfvpfvpvfpvf por favor por favooor. um som ou álbum que você gosta por favor!!',
  );

  for (let length = 1; length <= plea.length && !isBusy(); length++) {
    wish.textContent = words + plea.slice(0, length);
    await wait(60);
  }

  await wait(1000);

  for (let length = plea.length; length > 0 && !isBusy(); length--) {
    wish.textContent = words + plea.slice(0, length);
    await wait(25);
  }

  wish.textContent = words;
}

if (document.getElementById('queue-wish')) {
  acts.splice(1, 0, beg); // The journal has no wish
}
