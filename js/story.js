// Turns entries into pictures for my stories on Instagram, with the date and the title. The middle
// stays empty for a link sticker, and Chuvi points at it.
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
  const text = [formatDate(entry.date), title].filter(Boolean).join('\n\n');

  const write = (line, y) => context.fillText(line, canvas.width / 2, y, 900); // Squeezes wider words
  text.split('\n').reverse().forEach((line, i) => write(line, 780 - i * 80)); // From the bottom up
  write('↑', 1160);
  write('(=^.^=)', 1240);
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
  image.dataset.caption = 'the link is copied :) paste it in a link sticker, right above chuvi';
  openPicture(image);

  if (navigator.canShare?.({ files: [picture] })) { // Some computers can't
    try {
      await navigator.share({ files: [picture] });
    } catch (error) {
      console.error('Error sharing the story:', error); // Closing the menu is also an error
    }
  }
}
