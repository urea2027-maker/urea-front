import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test/renderAdmin';

const openCard = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(await screen.findByRole('button', { name: `View card of ${name}` }));
  return screen.getByRole('region', { name: 'Driver card' });
};

describe('driver card', () => {
  it('asks to pick a driver until one is selected', async () => {
    renderAdmin();
    await screen.findByText('Active operational fleet');
    expect(screen.getByText(/Select a driver on the map/)).toBeInTheDocument();
  });

  it('shows every field of the driver, from the table or from the map', async () => {
    const user = userEvent.setup();
    renderAdmin();

    const card = await openCard(user, 'Marcos Peña');
    expect(within(card).getByText('Marcos Peña')).toBeInTheDocument();
    expect(within(card).getByText('WMA-8422')).toBeInTheDocument();
    expect(within(card).getByText('CQA-1021')).toBeInTheDocument();
    expect(within(card).getByText('Hospital Central, São Paulo')).toBeInTheDocument();
    expect(within(card).getByText('Completed')).toBeInTheDocument();
    expect(within(card).getByText('On route')).toBeInTheDocument();
    expect(within(card).getByText('No active service orders.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Juliana Valente: Unassigned' }));
    const other = screen.getByRole('region', { name: 'Driver card' });
    expect(within(other).getByText('No scheduled destination')).toBeInTheDocument();
    expect(within(other).getByText('Not done')).toBeInTheDocument();
    expect(within(other).getByText('Unassigned')).toBeInTheDocument();
  });

  it('shows the detail of the active Service Order', async () => {
    const user = userEvent.setup();
    renderAdmin();

    const card = await openCard(user, 'Lucas Alencar');
    expect(within(card).getByText('OS-4921')).toBeInTheDocument();
    const order = within(card.querySelector('li')!);
    expect(order.getByText('Tractor unit')).toBeInTheDocument();
    expect(order.getByText('Mechanical failure')).toBeInTheDocument();
    expect(order.getByText('Lucas Alencar')).toBeInTheDocument(); // reported by
    expect(order.getByText('Pending')).toBeInTheDocument(); // current step
    expect(order.getByText(/\d+\/\d+\/\d+/)).toBeInTheDocument(); // report date
    expect(within(card).getByText('Stopped (with SO)')).toBeInTheDocument();
    expect(within(card).queryByText('No active service orders.')).not.toBeInTheDocument();
  });

  it('opens WhatsApp for the driver in a new tab', async () => {
    const user = userEvent.setup();
    renderAdmin();

    const card = await openCard(user, 'Marcos Peña');
    const link = within(card).getByRole('link', { name: 'Message Marcos Peña on WhatsApp' });
    expect(link).toHaveAttribute(
      'href',
      expect.stringMatching(/^https:\/\/wa\.me\/5511900000001\?text=/),
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('closes the card', async () => {
    const user = userEvent.setup();
    renderAdmin();

    const card = await openCard(user, 'Marcos Peña');
    await user.click(within(card).getByRole('button', { name: 'Close card' }));
    expect(screen.getByText(/Select a driver on the map/)).toBeInTheDocument();
  });
});

describe('destination assignment', () => {
  it('assigns a destination, updating the card and the table without creating an order', async () => {
    const user = userEvent.setup();
    renderAdmin();

    const card = await openCard(user, 'Juliana Valente');
    await user.type(within(card).getByLabelText('Assign destination'), '  Planta Campinas ');
    await user.click(within(card).getByRole('button', { name: 'Assign destination' }));

    expect(await within(card).findByText('Destination updated.')).toBeInTheDocument();
    expect(within(card).getAllByText('Planta Campinas').length).toBeGreaterThan(0);
    expect(within(card).getByText('On route')).toBeInTheDocument();
    expect(within(card).getByText('No active service orders.')).toBeInTheDocument();

    const row = screen.getByRole('rowheader', { name: 'Juliana Valente' }).closest('tr')!;
    expect(within(row).getByText('Planta Campinas')).toBeInTheDocument();
    expect(
      within(screen.getByText('Active Service Orders', { selector: 'p' }).closest('li')!).getByText(
        '2',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByText('Drivers on route').closest('li')!).getByText('5'),
    ).toBeInTheDocument();
  });

  it('replaces the destination of a driver that already has one', async () => {
    const user = userEvent.setup();
    renderAdmin();

    const card = await openCard(user, 'Marcos Peña');
    const field = within(card).getByLabelText('Assign destination');
    expect(field).toHaveValue('Hospital Central, São Paulo');
    await user.clear(field);
    await user.type(field, 'Base Guarulhos');
    await user.click(within(card).getByRole('button', { name: 'Assign destination' }));

    expect(await within(card).findByText('Destination updated.')).toBeInTheDocument();
    expect(within(card).queryByText('Hospital Central, São Paulo')).not.toBeInTheDocument();
  });
});
