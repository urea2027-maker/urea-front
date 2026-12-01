import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { PhotoEvidence } from '../PhotoEvidence/PhotoEvidence';
import { PhotoField } from './PhotoField';

function Harness({ onChange = () => {} }: { onChange?: (photo: string | null) => void }) {
  const [photo, setPhoto] = useState<string | null>(null);
  return (
    <PhotoField
      label="Photo of the failure"
      takeLabel="Take photo of the failure"
      value={photo}
      onChange={(next) => {
        setPhoto(next);
        onChange(next);
      }}
    />
  );
}

const png = new File([new Uint8Array(4)], 'fail.png', { type: 'image/png' });

describe('<PhotoField />', () => {
  it('starts without a photo and offers camera and gallery', () => {
    render(<Harness />);
    expect(screen.getByText('No photo attached')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Take photo of the failure' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Choose from gallery' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument();
  });

  it('opens the camera with one input and the gallery with another', () => {
    render(<Harness />);
    expect(
      screen.getByLabelText('Take photo of the failure', { selector: 'input' }),
    ).toHaveAttribute('capture', 'environment');
    expect(screen.getByLabelText('Choose from gallery', { selector: 'input' })).not.toHaveAttribute(
      'capture',
    );
  });

  it('previews a picked photo and removes it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.upload(screen.getByLabelText('Choose from gallery', { selector: 'input' }), png);
    const preview = await screen.findByRole('img', { name: 'Preview of the attached photo' });
    expect(preview).toHaveAttribute('src', expect.stringMatching(/^data:image\/png/));
    expect(onChange).toHaveBeenLastCalledWith(expect.stringMatching(/^data:image\/png/));

    await user.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('No photo attached')).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('accepts a photo taken with the camera', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.upload(
      screen.getByLabelText('Take photo of the failure', { selector: 'input' }),
      png,
    );
    expect(await screen.findByRole('img')).toBeInTheDocument();
  });

  it('refuses a file that is not an image and attaches nothing', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.upload(
      screen.getByLabelText('Choose from gallery', { selector: 'input' }),
      new File(['x'], 'notes.txt', { type: 'text/plain' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('The file is not an image.');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('No photo attached')).toBeInTheDocument();
  });

  it('refuses a photo above 10 MB', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.upload(
      screen.getByLabelText('Choose from gallery', { selector: 'input' }),
      new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('The photo is larger than 10 MB.');
  });

  it('clears the message once a valid photo is picked', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<Harness />);
    const gallery = screen.getByLabelText('Choose from gallery', { selector: 'input' });

    await user.upload(gallery, new File(['x'], 'notes.txt', { type: 'text/plain' }));
    await screen.findByRole('alert');
    await user.upload(gallery, png);

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(screen.getByRole('img')).toBeInTheDocument();
  });
});

describe('<PhotoEvidence />', () => {
  it('shows the photo under its label', () => {
    render(<PhotoEvidence label="Opening photo" src="data:image/png;base64,AAAA" />);
    expect(screen.getByRole('img', { name: 'Opening photo' })).toHaveAttribute(
      'src',
      'data:image/png;base64,AAAA',
    );
    expect(screen.getByText('Opening photo')).toBeInTheDocument();
  });

  it('says that no image was attached when there is no photo', () => {
    render(<PhotoEvidence label="Closing photo" />);
    expect(screen.getByText('Closing photo')).toBeInTheDocument();
    expect(screen.getByText('No image attached')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
