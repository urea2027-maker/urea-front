import { PHOTO_MAX_BYTES, PhotoError, readPhoto } from './photo';

const image = (size = 4, type = 'image/png') =>
  new File([new Uint8Array(size)], 'photo.png', { type });

describe('readPhoto', () => {
  it('reads an image as a data URL', async () => {
    expect(await readPhoto(image())).toMatch(/^data:image\/png;base64,/);
  });

  it('refuses a file that is not an image', async () => {
    const result = readPhoto(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    await expect(result).rejects.toBeInstanceOf(PhotoError);
    await expect(result).rejects.toMatchObject({ code: 'not_image' });
  });

  it('refuses an image above the limit, but accepts one exactly at it', async () => {
    await expect(readPhoto(image(PHOTO_MAX_BYTES + 1))).rejects.toMatchObject({
      code: 'too_large',
    });
    await expect(readPhoto(image(PHOTO_MAX_BYTES))).resolves.toMatch(/^data:image\/png/);
  });
});
