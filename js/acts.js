// Every few artists, the queue line does one of these acts to get people's attention.
const acts = [walkCapital];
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
