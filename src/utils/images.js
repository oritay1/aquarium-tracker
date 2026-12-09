// Client-side image compression for photos stored in Firestore (see savePhoto in services/firebase.js).

const MAX_DATA_URL_CHARS = 700_000; // keep each photo document far below Firestore's 1 MiB limit

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unsupported-image'));
    };
    img.src = url;
  });
}

// Resize so the longer side is at most `maxSide` px and encode as JPEG, lowering quality/size
// until the data URL fits. Returns { dataUrl, width, height }.
export async function compressImage(file, maxSide = 1024) {
  if (!file || !file.type.startsWith('image/')) throw new Error('unsupported-image');
  const img = await loadImage(file);
  let side = maxSide;
  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // flatten transparent PNGs onto white
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    for (const quality of [0.8, 0.7, 0.6]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_DATA_URL_CHARS) return { dataUrl, width, height };
    }
    side = Math.round(side * 0.75);
  }
  throw new Error('image-too-large');
}
