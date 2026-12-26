// Turns entries into pictures for my stories on Instagram, with the date, the title and the link.
const storyLink = 'www.joaohenri.io/journal';

function drawStory(entry) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;

  const context = canvas.getContext('2d');
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = 'black';
  context.font = '48px monospace';
  context.textAlign = 'center';

  // Long titles break between words, in lines of up to 30 letters
  const title = getTitle(entry).replace(/(.{1,30})( |$)/g, '$1\n').trim();
  const text = [formatDate(entry.date), title, storyLink].filter(Boolean).join('\n\n');

  text.split('\n').forEach((line, i, lines) => {
    const y = canvas.height / 2 + (i - (lines.length - 1) / 2) * 80;
    context.fillText(line, canvas.width / 2, y, 900); // Squeezes a word that is wider than that
  });
  return canvas;
}

// Shows the picture and opens the phone's menu to share it. A site can't add a link to a story,
// so this copies it, and I paste it in a link sticker.
async function postToStories(entry) {
  navigator.clipboard.writeText(`https://${storyLink}`);

  const blob = await new Promise(resolve => drawStory(entry).toBlob(resolve));
  const picture = new File([blob], 'story.png', { type: 'image/png' });

  const image = document.createElement('img');
  image.src = URL.createObjectURL(picture);
  image.dataset.caption = 'the link is copied :) you can paste it in a link sticker';
  openPicture(image);

  if (navigator.canShare?.({ files: [picture] })) { // Some computers can't
    try {
      await navigator.share({ files: [picture] });
    } catch (error) {
      console.error('Error sharing the story:', error); // Closing the menu is also an error
    }
  }
}
