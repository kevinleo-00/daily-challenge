import { fitWithin, PHOTO_JPEG_QUALITY, PHOTO_MAX_EDGE } from '../domain/photo';

/**
 * Shrinks a picked or captured photo to at most PHOTO_MAX_EDGE on its long edge
 * and re-encodes it as JPEG. WebKit applies the EXIF orientation when it decodes
 * the image, so the saved photo is upright. Rejects when the image cannot be read.
 */
export async function downscalePhoto(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, PHOTO_MAX_EDGE);
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('JPEG encoding failed'))), 'image/jpeg', PHOTO_JPEG_QUALITY),
    );
  } finally {
    URL.revokeObjectURL(url);
    // iOS caps total canvas memory, so release this one now instead of at garbage collection.
    canvas.width = canvas.height = 0;
  }
}
