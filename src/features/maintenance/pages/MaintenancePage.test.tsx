import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FleetError } from '@/features/fleet';
import { createMockFleetService } from '@/features/fleet/services/mockFleetService';
import { renderMaintenance } from '@/test/renderMaintenance';

type User = ReturnType<typeof userEvent.setup>;

const listSection = () =>
  screen.getByRole('heading', { level: 2, name: 'Open Service Orders' }).closest('section')!;
const mapSection = () =>
  screen.getByRole('heading', { level: 2, name: 'Units with an open SO' }).closest('section')!;
const rowIds = () =>
  within(listSection())
    .queryAllByRole('rowheader')
    .map((cell) => cell.textContent);
const markers = () => within(mapSection()).queryAllByRole('button');

async function load(options: Parameters<typeof renderMaintenance>[0] = {}) {
  const user = userEvent.setup();
  renderMaintenance(options);
  await screen.findByRole('rowheader', { name: 'OS-4921' });
  return user;
}

const sheet = () => screen.getByRole('region', { name: 'Service Order OS-4921' });
const png = new File([new Uint8Array(4)], 'repair.png', { type: 'image/png' });

async function openSheet(user: User, id = 'OS-4921') {
  await user.click(screen.getByRole('button', { name: `View sheet of order ${id}` }));
  return screen.getByRole('region', { name: `Service Order ${id}` });
}

describe('Maintenance module: header and shell', () => {
  it('shows the title, the photo or initials, and the name of the technician', async () => {
    await load();
    const header = screen.getByText('Maintenance Urea').closest('header')!;

    expect(within(header).getByText('MAINTENANCE')).toBeInTheDocument();
    expect(within(header).getByText('MU')).toBeInTheDocument(); // initials: no photo yet
    expect(screen.getByRole('heading', { level: 1, name: 'Service Orders' })).toBeInTheDocument();
  });

  it('has the Maintenance and Settings entries and the UREA footer', async () => {
    await load();
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });

    expect(
      within(nav)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Maintenance', 'Settings']);
    expect(screen.getByText('Powered by UREA')).toBeInTheDocument();
  });

  it('offers the shared Settings page', async () => {
    renderMaintenance({ route: '/maintenance/settings' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
  });
});

describe('Maintenance module: map and list', () => {
  it('lists only the open orders, newest first, with their data', async () => {
    await load();

    expect(rowIds()).toEqual(['OS-4921', 'OS-4917']); // OS-4880 is released
    const row = within(listSection()).getByRole('rowheader', { name: 'OS-4921' }).closest('tr')!;
    expect(within(row).getByText('Lucas Alencar')).toBeInTheDocument();
    expect(within(row).getByText('WMA-7310 / CQA-0447')).toBeInTheDocument();
    expect(within(row).getByText('Mechanical failure')).toBeInTheDocument();
    expect(within(row).getByText('Pending')).toBeInTheDocument();
    expect(within(row).getByText(/\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/)).toBeInTheDocument();
  });

  it('puts a marker only on the units with an open order', async () => {
    await load();

    expect(markers().map((m) => m.getAttribute('aria-label'))).toEqual([
      'Lucas Alencar: order OS-4921',
      'André Guimarães: order OS-4917',
    ]);
  });

  it('shows driver, unit, reason and location when a marker is clicked, and opens the sheet', async () => {
    const user = await load();
    expect(within(mapSection()).getByText(/Select a marker/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lucas Alencar: order OS-4921' }));

    const details = within(mapSection());
    expect(details.getByText('Selected unit')).toBeInTheDocument();
    expect(details.getByText('Lucas Alencar')).toBeInTheDocument();
    expect(details.getByText('WMA-7310 / CQA-0447')).toBeInTheDocument();
    expect(details.getByText('Mechanical failure')).toBeInTheDocument();
    expect(details.getByText('-23.7200, -46.5200')).toBeInTheDocument();
    expect(sheet()).toBeInTheDocument();
  });

  it('says so when there are no open orders', async () => {
    const service = createMockFleetService({ delayMs: 0, data: {} });
    renderMaintenance({ service });

    expect(await screen.findByText('There are no open service orders.')).toBeInTheDocument();
    expect(screen.getByText('There are no units with an open Service Order.')).toBeInTheDocument();
  });

  it('shows the error and retries when the fleet cannot be loaded', async () => {
    const user = userEvent.setup();
    const service = createMockFleetService({ delayMs: 0 });
    const getFleet = vi.spyOn(service, 'getFleet').mockRejectedValueOnce(new FleetError('network'));
    renderMaintenance({ service });

    expect(await screen.findByRole('alert')).toHaveTextContent('We could not load the fleet data.');
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('rowheader', { name: 'OS-4921' })).toBeInTheDocument();
    expect(getFleet).toHaveBeenCalledTimes(2);
  });
});

describe('Maintenance module: search', () => {
  const search = () => screen.getByRole('searchbox', { name: 'Search' });

  it('filters list and map by driver name, ignoring case and accents', async () => {
    const user = await load();
    await user.type(search(), 'ANDRE');

    expect(rowIds()).toEqual(['OS-4917']);
    expect(markers()).toHaveLength(1);
  });

  it('filters by tractor number and by trailer number', async () => {
    const user = await load();

    await user.type(search(), 'wma-7310');
    expect(rowIds()).toEqual(['OS-4921']);

    await user.clear(search());
    await user.type(search(), 'CQA-0842');
    expect(rowIds()).toEqual(['OS-4917']);
  });

  it('says that nothing matches, and shows everything again once cleared', async () => {
    const user = await load();
    await user.type(search(), 'zzz');

    expect(within(listSection()).getByText('No order matches your search.')).toBeInTheDocument();
    expect(within(mapSection()).getByText('No unit matches your search.')).toBeInTheDocument();
    expect(markers()).toHaveLength(0);

    await user.clear(search());
    expect(rowIds()).toEqual(['OS-4921', 'OS-4917']);
    expect(markers()).toHaveLength(2);
  });
});

describe('Maintenance module: Service Order sheet', () => {
  it('shows the three sections, with the general data of the order', async () => {
    const user = await load();
    const region = within(await openSheet(user, 'OS-4917'));

    expect(
      region.getByRole('heading', { level: 3, name: 'General information' }),
    ).toBeInTheDocument();
    expect(region.getByText('André Guimarães')).toBeInTheDocument();
    expect(region.getByText('WMA-4415')).toBeInTheDocument();
    expect(region.getByText('CQA-0842')).toBeInTheDocument();
    expect(region.getByText('Expired or missing documents')).toBeInTheDocument();
    expect(region.getByText(/certificado de la carreta/)).toBeInTheDocument();
    expect(
      region.getByRole('heading', { level: 3, name: 'Opening photo evidence' }),
    ).toBeInTheDocument();
    expect(
      region.getByRole('heading', { level: 3, name: 'Repair and closure record' }),
    ).toBeInTheDocument();
  });

  it('shows the photo the driver took when opening the order', async () => {
    const user = await load();
    const region = within(await openSheet(user, 'OS-4917'));

    expect(region.getByRole('img', { name: 'Photo of the failure' })).toHaveAttribute(
      'src',
      expect.stringMatching(/^data:image\/svg\+xml/),
    );
  });

  it('says that no image was attached when the driver sent none', async () => {
    const user = await load();
    const region = within(await openSheet(user));

    expect(region.getByText('No image attached')).toBeInTheDocument();
    expect(region.queryByRole('img', { name: 'Photo of the failure' })).not.toBeInTheDocument();
  });

  it('closes', async () => {
    const user = await load();
    await openSheet(user);
    await user.click(within(sheet()).getByRole('button', { name: 'Close sheet' }));
    expect(screen.queryByRole('region', { name: 'Service Order OS-4921' })).not.toBeInTheDocument();
  });
});

const NOTES = 'Description of the work performed';
const RELEASE = 'COMPLETE AND RELEASE UNIT';

describe('Maintenance module: release', () => {
  it('offers the description, the repair photo and the release button', async () => {
    const user = await load();
    const region = within(await openSheet(user));

    expect(region.getByLabelText(NOTES)).toBeInTheDocument();
    expect(region.getByRole('button', { name: 'Take repair photo' })).toBeEnabled();
    expect(region.getByRole('button', { name: 'Choose from gallery' })).toBeEnabled();
    expect(region.getByRole('button', { name: RELEASE })).toBeEnabled();
  });

  it('asks for the description and releases nothing while it is empty', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    const release = vi.spyOn(service, 'releaseServiceOrder');
    const user = await load({ service });
    const region = within(await openSheet(user));

    await user.click(region.getByRole('button', { name: RELEASE }));

    expect(await region.findByText('Describe the work performed.')).toBeInTheDocument();
    expect(release).not.toHaveBeenCalled();
    expect(rowIds()).toContain('OS-4921');
  });

  it('closes the order with description and photo, and frees the unit from map and list', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    const user = await load({ service });
    const region = within(await openSheet(user));

    await user.type(region.getByLabelText(NOTES), 'Cambio de turbo');
    await user.upload(region.getByLabelText('Take repair photo', { selector: 'input' }), png);
    await region.findByRole('img', { name: 'Preview of the attached photo' });
    await user.click(region.getByRole('button', { name: RELEASE }));

    expect(await region.findByRole('status')).toHaveTextContent(
      'Unit released. The driver and the administrator were notified.',
    );
    // Out of the open views...
    expect(rowIds()).toEqual(['OS-4917']);
    expect(markers()).toHaveLength(1);
    // ...while the sheet stays, read-only, with what was stored.
    expect(region.queryByRole('button', { name: RELEASE })).not.toBeInTheDocument();
    expect(region.getByText('Cambio de turbo')).toBeInTheDocument();
    expect(region.getByRole('img', { name: 'Photo of the repair' })).toHaveAttribute(
      'src',
      expect.stringMatching(/^data:image\/png/),
    );

    const stored = (await service.getFleet('white-martins')).serviceOrders.find(
      (o) => o.id === 'OS-4921',
    )!;
    expect(stored).toMatchObject({ status: 'released', closingNotes: 'Cambio de turbo' });
    expect(stored.closingPhoto).toMatch(/^data:image\/png/);
    expect(service.notifications).toEqual([
      { orderId: 'OS-4921', driverId: 'drv-03', at: stored.releasedAt },
    ]);
  });

  it('releases without a photo', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    const user = await load({ service });
    const region = within(await openSheet(user));

    await user.type(region.getByLabelText(NOTES), 'Ajuste de frenos');
    await user.click(region.getByRole('button', { name: RELEASE }));

    expect(await region.findByRole('status')).toBeInTheDocument();
    const stored = (await service.getFleet('white-martins')).serviceOrders.find(
      (o) => o.id === 'OS-4921',
    )!;
    expect(stored.closingPhoto).toBeUndefined();
    expect(stored.closingNotes).toBe('Ajuste de frenos');
  });

  it('shows the error in place and keeps the order open when releasing fails', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    vi.spyOn(service, 'releaseServiceOrder').mockRejectedValue(new FleetError('network'));
    const user = await load({ service });
    const region = within(await openSheet(user));

    await user.type(region.getByLabelText(NOTES), 'Cambio de turbo');
    await user.click(region.getByRole('button', { name: RELEASE }));

    expect(await region.findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(region.getByLabelText(NOTES)).toHaveValue('Cambio de turbo');
    expect(rowIds()).toContain('OS-4921');
  });

  it('releases once when the button is pressed twice quickly', async () => {
    const service = createMockFleetService({ delayMs: 20 });
    const release = vi.spyOn(service, 'releaseServiceOrder');
    const user = await load({ service });
    const region = within(await openSheet(user));

    await user.type(region.getByLabelText(NOTES), 'Listo');
    await user.dblClick(region.getByRole('button', { name: RELEASE }));

    await region.findByRole('status');
    expect(release).toHaveBeenCalledTimes(1);
  });
});

describe('Maintenance module: open a Service Order by hand', () => {
  it('opens the shared form and adds the new order to the list and the map', async () => {
    const user = await load();
    await user.click(screen.getByRole('button', { name: 'OPEN SERVICE ORDER' }));

    const dialog = screen.getByRole('dialog', { name: 'New Service Order' });
    expect(within(dialog).getByText('Reported by: Maintenance Urea')).toBeInTheDocument();
    await user.selectOptions(within(dialog).getByLabelText('Driver'), 'Marcos Peña');
    await user.selectOptions(within(dialog).getByLabelText('Affected unit'), 'Tractor unit');
    await user.selectOptions(within(dialog).getByLabelText('Problem type'), 'Mechanical failure');
    await user.click(within(dialog).getByRole('button', { name: 'Create service order' }));
    await user.click(await within(dialog).findByRole('button', { name: 'Close' }));

    expect(rowIds()).toEqual(['OS-4922', 'OS-4921', 'OS-4917']);
    expect(markers()).toHaveLength(3);
  });
});
