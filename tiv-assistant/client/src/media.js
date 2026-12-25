const MAX = 2 * 1024 * 1024;

// Makes a photo small enough to upload (max 1280 px, JPEG). Audio files are only size-checked.
export async function prepareFile(file) {
  if (file.type.startsWith('audio/')) {
    if (file.size > MAX) throw new Error('Audio files must be under 2 MB.');
    return file;
  }
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo or an audio file.');
  if (file.type === 'image/gif') {
    if (file.size > MAX) throw new Error('GIF files must be under 2 MB.');
    return file;
  }
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('That photo could not be read. Try a JPG or PNG.'); }
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const toBlob = (q) => new Promise((res) => canvas.toBlob(res, 'image/jpeg', q));
  let blob = await toBlob(0.82);
  if (blob && blob.size > MAX) blob = await toBlob(0.6);
  if (!blob || blob.size > MAX) throw new Error('That photo is too large. Try a smaller one.');
  return blob;
}

export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
