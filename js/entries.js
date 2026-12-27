// Turns the entries of the journal into HTML.
const journalURL = 'https://website-backend-925461270715.us-central1.run.app/journal';

// Drawings from the same day become a single entry, so that they don't take the whole page. The
// ones with a title of their own stay alone.
function bundleDrawings(entries) {
  return entries.flatMap(entry => {
    const drawings = entries.filter(other => other.drawing && !other.title && other.date === entry.date);
    if (drawings.length < 2 || !drawings.includes(entry)) {
      return entry;
    }
    return entry === drawings[0] ? { date: entry.date, text: '', drawings } : [];
  });
}

// The previous entry is the one right above it, if there's any
function createEntry(entry, previousEntry) {
  const article = document.createElement('article');
  article.className = 'entry';

  // Each day shows its date only once, but an entry with a title always has its own header.
  // So does the one after a drawing, or it would look like the visitor wrote it.
  if (getTitle(entry) || entry.date !== previousEntry?.date || previousEntry.drawing) {
    article.append(createHeader(entry));
  }

  if (entry.drawing) {
    article.classList.add('drawing');
    article.append(createPicture('', entry.drawing, 256, 256));
  } else if (entry.drawings) {
    article.append(createRows(entry.drawings.map(createSmallDrawing)));
  }

  article.append(...createParagraphs(entry.text));
  return article;
}

function createHeader(entry) {
  const date = document.createElement('time');
  date.dateTime = entry.date;
  date.textContent = formatDate(entry.date);

  const title = document.createElement('h2');
  title.textContent = getTitle(entry);

  const header = document.createElement('header');
  header.append(date, title);
  return header;
}

// Drawings are from visitors, who can sign them
function getTitle(entry) {
  if (entry.drawing && !entry.title) {
    return translate(`from ${entry.name || 'a friend'}`, `de ${entry.name || 'um amigo'}`);
  }
  return entry.title || '';
}

// 2026-12-21 becomes 21 December 2026
function formatDate(date) {
  // A date alone is midnight in UTC, which is still the day before in Brazil
  return new Date(date).toLocaleDateString(translate('en-GB', 'pt-BR'), { dateStyle: 'long', timeZone: 'UTC' });
}

// Like ![my cat](abc-800x600.jpeg small){he hates baths}. Only the name is mandatory. The subtitle
// is always below the picture, but the caption only shows up when someone clicks it.
const picturePattern = / *!\[(.*?)\]\(([\w-]+-(\d+)x(\d+)\.\w+)(?: (small|medium|large))?\)(?:\{(.*?)\})? */g;

// Pictures without a blank line between them
const groupPattern = new RegExp(`(${picturePattern.source}\n?)+`, 'g');

// Lines that start with >, like in old e-mails. It's how I quote the questions that I answer.
const quotePattern = /(^>.*\n?)+/gm;

// Blank lines separate the paragraphs. Pictures, groups of pictures and quotes always get a
// paragraph of their own, even when there's text right before or after them.
function createParagraphs(text) {
  const paragraphs = text
    .replace(groupPattern, '\n\n$&\n\n')
    .replace(quotePattern, '\n\n$&\n\n')
    .split(/\n\s*\n/);

  return paragraphs.filter(Boolean).map(paragraph => {
    if (paragraph.startsWith('>')) {
      return createQuote(paragraph);
    }

    const pictures = [...paragraph.matchAll(picturePattern)];
    if (pictures.length > 1) {
      return createGroup(pictures);
    }
    if (pictures.length === 1) {
      return createPicture(...pictures[0].slice(1));
    }

    const p = document.createElement('p');
    p.textContent = paragraph;
    return p;
  });
}

// Each line on the screen starts with a >, even when a long one breaks. journal.css hides the
// ones that are left over.
function createQuote(paragraph) {
  const quote = document.createElement('blockquote');
  quote.textContent = paragraph.replace(/^> ?/gm, '');
  quote.dataset.marks = '>'.repeat(paragraph.length);
  return quote;
}

function createPicture(subtitle, name, width, height, size = 'medium', caption) {
  const figcaption = document.createElement('figcaption');
  figcaption.textContent = subtitle;

  const picture = document.createElement('figure');
  picture.className = size;
  picture.append(createImage(subtitle, name, width, height, caption), figcaption);
  return picture;
}

function createGroup(pictures) {
  return createRows(pictures.map(([, subtitle, name, width, height, , caption]) => {
    const image = createImage(subtitle, name, width, height, caption);
    image.style.setProperty('--ratio', width / height);
    return image;
  }));
}

// Small pictures side by side. They're split evenly in rows, so that none of them is alone.
function createRows(pictures) {
  const group = document.createElement('div');
  group.className = 'group';

  const maxInRow = matchMedia('(max-width: 680px)').matches ? 3 : 5;
  for (let rows = Math.ceil(pictures.length / maxInRow); rows > 0; rows--) {
    const row = document.createElement('div');
    row.append(...pictures.splice(0, Math.ceil(pictures.length / rows)));
    group.append(row);
  }
  return group;
}

// A drawing with the name of who drew it. Their message shows up when someone clicks it.
function createSmallDrawing({ drawing, name = translate('a friend', 'um amigo'), text }) {
  const signature = document.createElement('figcaption');
  signature.textContent = name;

  const figure = document.createElement('figure');
  figure.append(createImage('', drawing, 512, 512, text && `${name}: ${text}`), signature);
  return figure;
}

// An image that opens over the page when it's clicked
function createImage(subtitle, name, width, height, caption = '') {
  const image = document.createElement('img');
  image.loading = 'lazy'; // Only loads it when it's about to show up
  image.src = `${journalURL}/pictures/${name}`;
  image.alt = caption || subtitle;
  image.dataset.caption = caption;
  // Leaves the right space for the picture before it loads
  image.width = width;
  image.height = height;

  const link = document.createElement('a');
  link.href = image.src;
  link.ariaLabel = translate('open this picture', 'abrir a imagem');
  link.append(image);
  link.addEventListener('click', event => {
    event.preventDefault();
    openPicture(image);
  });
  return link;
}

// Shows a picture as big as the screen allows, and its caption. Clicking anywhere or pressing esc
// closes it.
const openedPicture = document.createElement('dialog');
openedPicture.id = 'opened-picture';
openedPicture.addEventListener('click', () => openedPicture.close());
openedPicture.addEventListener('close', () => document.activeElement.blur()); // Esc leaves a border in the small one
document.body.append(openedPicture);

function openPicture(image) {
  const caption = document.createElement('p');
  caption.textContent = image.dataset.caption;
  openedPicture.replaceChildren(image.cloneNode(), caption);
  openedPicture.showModal();
}
