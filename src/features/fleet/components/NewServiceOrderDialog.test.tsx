import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FleetError } from '@/features/fleet';
import { createMockFleetService } from '@/features/fleet/services/mockFleetService';
import { renderAdmin } from '@/test/renderAdmin';

async function openDialog(service = createMockFleetService({ delayMs: 0 })) {
  const user = userEvent.setup();
  renderAdmin({ service });
  await user.click(await screen.findByRole('button', { name: 'New Service Order' }));
  return { user, dialog: screen.getByRole('dialog', { name: 'New Service Order' }), service };
}

async function fill(user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) {
  await user.selectOptions(within(dialog).getByLabelText('Driver'), 'Marcos Peña');
  await user.selectOptions(within(dialog).getByLabelText('Affected unit'), 'Tractor unit');
  await user.selectOptions(within(dialog).getByLabelText('Problem type'), 'Mechanical failure');
}

describe('New Service Order', () => {
  it('is disabled until the fleet is loaded, then opens the form', async () => {
    const user = userEvent.setup();
    renderAdmin();
    expect(screen.getByRole('button', { name: 'New Service Order' })).toBeDisabled();

    await user.click(await screen.findByRole('button', { name: 'New Service Order' }));
    const dialog = screen.getByRole('dialog', { name: 'New Service Order' });
    expect(within(dialog).getByText(/only an event that prevents/i)).toBeInTheDocument();
    expect(within(dialog).getByText('Reported by: Demo Urea')).toBeInTheDocument();
    expect(within(dialog).getAllByRole('option', { name: /^(Marcos|Thiago)/ })).toHaveLength(2);
  });

  it('is only on the Control Panel, not in the header or on Settings', async () => {
    renderAdmin({ route: '/admin/settings' });
    await screen.findByRole('heading', { level: 1, name: 'Settings' });
    expect(screen.queryByRole('button', { name: 'New Service Order' })).not.toBeInTheDocument();
  });

  it('asks for the three fields and creates nothing while one is missing', async () => {
    const { user, dialog, service } = await openDialog();
    const create = vi.spyOn(service, 'createServiceOrder');

    await user.click(within(dialog).getByRole('button', { name: 'Create service order' }));

    expect(await within(dialog).findByText('Select a driver.')).toBeInTheDocument();
    expect(within(dialog).getByText('Select the affected unit.')).toBeInTheDocument();
    expect(within(dialog).getByText('Select the problem type.')).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it('creates a Pending order that blocks the driver and the affected tractor', async () => {
    const { user, dialog } = await openDialog();
    await fill(user, dialog);
    await user.click(within(dialog).getByRole('button', { name: 'Create service order' }));

    expect(await within(dialog).findByRole('status')).toHaveTextContent(/Order OS-\d+ created/);
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const cardOf = (name: string) => screen.getByText(name).closest('li') as HTMLElement;
    expect(within(cardOf('Active Service Orders')).getByText('3')).toBeInTheDocument();
    expect(within(cardOf('Drivers on route')).getByText('3')).toBeInTheDocument();
    const fleet = screen.getByText('Active operational fleet').closest('li')!;
    expect(fleet).toHaveTextContent('8 / 10');
    expect(within(fleet).getByText('2 Immobilized')).toBeInTheDocument();
    expect(within(fleet).getByText('10 Cryogenic Trailers OK')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Marcos Peña: Stopped (with SO)' })).toHaveAttribute(
      'data-status',
      'stopped_os',
    );
    await user.click(screen.getByRole('button', { name: 'View card of Marcos Peña' }));
    const card = screen.getByRole('region', { name: 'Driver card' });
    expect(within(card).getByText('Demo Urea')).toBeInTheDocument(); // reported by
    expect(
      within(card).getByRole('link', { name: 'View dispatch assignments' }),
    ).toHaveAttribute('href', '/admin/assignments');
  });

  it('attaches an optional photo, with preview and removal, as the opening photo', async () => {
    const { user, dialog, service } = await openDialog();
    const image = new File([new Uint8Array(4)], 'fail.png', { type: 'image/png' });
    expect(within(dialog).getByText('No photo attached')).toBeInTheDocument();

    const gallery = within(dialog).getByLabelText('Choose from gallery', { selector: 'input' });
    await user.upload(gallery, image);
    await within(dialog).findByRole('img', { name: 'Preview of the attached photo' });
    await user.click(within(dialog).getByRole('button', { name: 'Remove photo' }));
    expect(within(dialog).queryByRole('img')).not.toBeInTheDocument();

    await user.upload(
      within(dialog).getByLabelText('Take photo of the failure', { selector: 'input' }),
      image,
    );
    await within(dialog).findByRole('img', { name: 'Preview of the attached photo' });
    await fill(user, dialog);
    await user.click(within(dialog).getByRole('button', { name: 'Create service order' }));
    await within(dialog).findByRole('status');

    const orders = (await service.getFleet('white-martins')).serviceOrders;
    expect(orders.at(-1)!.openingPhoto).toMatch(/^data:image\/png;base64,/);
  });

  it('creates the order without a photo when none is attached', async () => {
    const { user, dialog, service } = await openDialog();
    await fill(user, dialog);
    await user.click(within(dialog).getByRole('button', { name: 'Create service order' }));
    await within(dialog).findByRole('status');

    const orders = (await service.getFleet('white-martins')).serviceOrders;
    expect(orders.at(-1)!.openingPhoto).toBeUndefined();
  });

  it('closes without creating anything when cancelled', async () => {
    const { user, dialog, service } = await openDialog();
    const create = vi.spyOn(service, 'createServiceOrder');

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it('shows the error when creating fails and keeps the form', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    vi.spyOn(service, 'createServiceOrder').mockRejectedValue(new FleetError('network'));
    const { user, dialog } = await openDialog(service);

    await fill(user, dialog);
    await user.click(within(dialog).getByRole('button', { name: 'Create service order' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(within(dialog).getByLabelText('Driver')).toHaveValue('drv-01');
  });
});
