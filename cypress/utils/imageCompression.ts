export const FIVE_MB = 5 * 1024 * 1024;

type TestWindow = Window & typeof globalThis;

export const createNoisyPng = (win: TestWindow): Promise<File> => {
  const canvas = win.document.createElement('canvas');
  canvas.width = 3000;
  canvas.height = 2000;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Could not create canvas context');
  }

  const imageData = context.createImageData(canvas.width, canvas.height);
  const data = imageData.data;
  const chunk = new Uint8Array(65536);
  for (let offset = 0; offset < data.length; offset += chunk.length) {
    win.crypto.getRandomValues(chunk);
    data.set(
      chunk.subarray(0, Math.min(chunk.length, data.length - offset)),
      offset
    );
  }
  for (let alpha = 3; alpha < data.length; alpha += 4) {
    data[alpha] = 255;
  }
  context.putImageData(imageData, 0, 0);

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) {
        reject(new Error('Could not create test image'));
        return;
      }
      resolve(new win.File([blob], 'large-image.png', { type: 'image/png' }));
    }, 'image/png');
  });
};

export const dropFile = (win: TestWindow, file: File) => {
  const dataTransfer = new win.DataTransfer();
  dataTransfer.items.add(file);

  const fileInput =
    win.document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!fileInput) {
    throw new Error('Could not find the image upload input');
  }

  fileInput.files = dataTransfer.files;
  fileInput.dispatchEvent(new win.Event('change', { bubbles: true }));
};
