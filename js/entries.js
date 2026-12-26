// Turns the entries of the journal into HTML.
const journalURL = 'https://website-backend-925461270715.us-central1.run.app/journal';

function createEntry(entry) {
  const date = document.createElement('time');
  date.dateTime = entry.date;
  date.textContent = formatDate(entry.date);

  const title = document.createElement('h2');
  title.textContent = entry.title || '';

  const header = document.createElement('header');
  header.append(date, title);

  const article = document.createElement('article');
  article.className = 'entry';
  article.append(header, ...createParagraphs(entry.text));
  return article;
}

// 2026-12-21 becomes 21 December 2026
function formatDate(date) {
  // A date alone is midnight in UTC, which is still the day before in Brazil
  return new Date(date).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
}

// Like ![my cat](abc-800x600.jpeg)
const picturePattern = / *!\[([^\]]*)\]\(([\w-]+-(\d+)x(\d+)\.\w+)\) */g;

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

function createPicture(description, name, width, height) {
  const picture = document.createElement('img');
  picture.loading = 'lazy'; // Only loads it when it's about to show up
  picture.src = `${journalURL}/pictures/${name}`;
  picture.alt = description;
  // Leaves the right space for the picture before it loads
  picture.width = width;
  picture.height = height;
  return picture;
}
