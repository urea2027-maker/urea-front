/** Largest photo accepted; bigger files are rejected instead of being kept in memory. */
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

export type PhotoErrorCode = 'not_image' | 'too_large' | 'unreadable';

/** Why a photo was refused. `code` tells the UI what went wrong; the UI owns the wording. */
export class PhotoError extends Error {
  readonly code: PhotoErrorCode;

  constructor(code: PhotoErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = 'PhotoError';
    this.code = code;
  }
}

/** Reads a picked image as a data URL. Rejects with a `PhotoError` for non-images, big files and read failures. */
export interface ReadPhotoOptions {
  maxBytes?: number;
  allowedTypes?: readonly string[];
}

export function readPhoto(file: File, options: ReadPhotoOptions = {}): Promise<string> {
  const allowedTypes = options.allowedTypes;
  if (!file.type.startsWith('image/') || (allowedTypes && !allowedTypes.includes(file.type))) {
    return Promise.reject(new PhotoError('not_image'));
  }
  if (file.size > (options.maxBytes ?? PHOTO_MAX_BYTES))
    return Promise.reject(new PhotoError('too_large'));

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new PhotoError('unreadable'));
    reader.onerror = () => reject(new PhotoError('unreadable', { cause: reader.error }));
    reader.readAsDataURL(file);
  });
}
