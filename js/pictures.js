// Makes pictures smaller before they go to the journal.
const maxPictureSize = 1600; // In pixels. It's enough to look sharp on phones too.

// Drawing the picture again also leaves out what phones write in the file, like where it was taken.
async function shrinkPicture(file) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, maxPictureSize / Math.max(picture.width, picture.height));

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);

  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  // JPEGs can't be transparent
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);

  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}
