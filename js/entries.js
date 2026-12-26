// Turns the entries of the journal into HTML.
const journalURL = 'https://website-backend-925461270715.us-central1.run.app/journal';

// The previous entry is the one right above it, if there's any
function createEntry(entry, previousEntry) {
  const article = document.createElement('article');
  article.className = 'entry';

  // Each day shows its date only once, but an entry with a title always has its own header
  if (entry.title || entry.date !== previousEntry?.date) {
    article.append(createHeader(entry));
  }

  article.append(...createParagraphs(entry.text));
  return article;
}

function createHeader(entry) {
  const date = document.createElement('time');
  date.dateTime = entry.date;
  date.textContent = formatDate(entry.date);

  const title = document.createElement('h2');
  title.textContent = entry.title || '';

  const header = document.createElement('header');
  header.append(date, title);
  return header;
}

// 2026-12-21 becomes 21 December 2026
function formatDate(date) {
  // A date alone is midnight in UTC, which is still the day before in Brazil
  return new Date(date).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
}

// Like ![my cat](abc-800x600.jpeg small). The subtitle and the size are optional.
const picturePattern = / *!\[(.*?)\]\(([\w-]+-(\d+)x(\d+)\.\w+)(?: (small|medium|large))?\) */g;

// Blank lines separate the paragraphs. Pictures always get a paragraph of their own, even
// when there's text right before or after them.
function createParagraphs(text) {
  const paragraphs = text.replace(picturePattern, '\n\n$&\n\n').split(/\n\s*\n/);

  return paragraphs.filter(Boolean).map(paragraph => {
    const [picture] = paragraph.matchAll(picturePattern);
    if (picture) {
      return createPicture(...picture.slice(1));
    }

    const p = document.createElement('p');
    p.textContent = paragraph;
    return p;
  });
}

function createPicture(subtitle, name, width, height, size = 'medium') {
  const image = document.createElement('img');
  image.loading = 'lazy'; // Only loads it when it's about to show up
  image.src = `${journalURL}/pictures/${name}`;
  image.alt = subtitle;
  // Leaves the right space for the picture before it loads
  image.width = width;
  image.height = height;

  const caption = document.createElement('figcaption');
  caption.textContent = subtitle;

  const picture = document.createElement('figure');
  picture.className = size;
  picture.append(image, caption);
  return picture;
}
