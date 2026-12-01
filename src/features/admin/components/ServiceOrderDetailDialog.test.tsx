import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test/renderAdmin';

async function open(id: string) {
  const user = userEvent.setup();
  renderAdmin();
  await user.click(await screen.findByRole('button', { name: `View detail of ${id}` }));
  return { user, dialog: screen.getByRole('dialog', { name: `Service Order ${id}` }) };
}

describe('Service Orders table (admin)', () => {
  it('lists every order, open and released, newest first', async () => {
    renderAdmin();
    const heading = await screen.findByRole('heading', { level: 2, name: 'Service Orders' });
    const region = heading.closest('section')!;

    const ids = within(region)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('rowheader')[0]!.textContent);
    expect(ids).toEqual(['OS-4921', 'OS-4917', 'OS-4880']);
    expect(within(region).getAllByText('Unit released')).toHaveLength(1);
  });
});

describe('Service Order detail (admin)', () => {
  it('shows the opening and the closing photo, each with its label, plus notes and dates', async () => {
    const { dialog } = await open('OS-4880');

    expect(within(dialog).getByRole('img', { name: 'Opening photo' })).toHaveAttribute(
      'src',
      expect.stringMatching(/^data:image\/svg\+xml/),
    );
    expect(within(dialog).getByRole('img', { name: 'Closing photo' })).toHaveAttribute(
      'src',
      expect.stringMatching(/^data:image\/svg\+xml/),
    );
    expect(within(dialog).getByText('Opening photo')).toBeInTheDocument();
    expect(within(dialog).getByText('Closing photo')).toBeInTheDocument();

    expect(within(dialog).getByText(/Pérdida de presión/)).toBeInTheDocument(); // the driver
    expect(within(dialog).getByText(/Se reemplazó la válvula/)).toBeInTheDocument(); // the technician
    expect(within(dialog).getByText('Driver (opening)')).toBeInTheDocument();
    expect(within(dialog).getByText('Technician (closing)')).toBeInTheDocument();

    expect(within(dialog).getByText('Reported at')).toBeInTheDocument();
    expect(within(dialog).getByText('Released at')).toBeInTheDocument();
    expect(within(dialog).queryByText('Not released yet')).not.toBeInTheDocument();
    expect(within(dialog).getByText('Roberto Costa')).toBeInTheDocument();
    expect(within(dialog).getByText('WMA-5120')).toBeInTheDocument();
  });

  it('says that no image was attached for both photos, and that it was not released', async () => {
    const { dialog } = await open('OS-4921');

    expect(within(dialog).getAllByText('No image attached')).toHaveLength(2);
    expect(within(dialog).queryByRole('img')).not.toBeInTheDocument();
    expect(within(dialog).getAllByText('No observations.')).toHaveLength(2);
    expect(within(dialog).getByText('Not released yet')).toBeInTheDocument();
  });

  it('shows the opening photo of an open order and no closing photo yet', async () => {
    const { dialog } = await open('OS-4917');

    expect(within(dialog).getByRole('img', { name: 'Opening photo' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('img', { name: 'Closing photo' })).not.toBeInTheDocument();
    expect(within(dialog).getByText('No image attached')).toBeInTheDocument();
  });

  it('closes', async () => {
    const { user, dialog } = await open('OS-4921');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
