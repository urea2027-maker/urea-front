import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FleetService } from '@/features/fleet';
import { createMockFleetService } from '@/features/fleet/services/mockFleetService';
import { renderAdmin } from '@/test/renderAdmin';

const card = (name: string) => screen.getByText(name).closest('li') as HTMLElement;

describe('admin shell', () => {
  it('shows the company logo, the admin menu entries and the UREA footer', async () => {
    renderAdmin();
    await screen.findByText('Active operational fleet');

    expect(screen.getByRole('img', { name: 'White Martins' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual([
      'Control Panel',
      'User management',
      'Fleet management',
      'Dispatch assignments',
      'Settings',
    ]);
    expect(within(nav).getByRole('link', { name: 'Control Panel' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText('Powered by UREA')).toBeInTheDocument();
    expect(screen.getByText('White Martins fleet')).toBeInTheDocument();
  });

  it('shows the admin in session in the header, without language or theme controls', async () => {
    renderAdmin();
    const header = screen.getAllByRole('banner')[0];

    expect(within(header).getByText('Administrator')).toBeInTheDocument();
    expect(within(header).getByText('DU')).toBeInTheDocument(); // initials: no photo yet
    expect(
      within(header).queryByRole('button', { name: 'New Service Order' }),
    ).not.toBeInTheDocument();
    expect(within(header).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(header).queryByRole('group', { name: 'Theme' })).not.toBeInTheDocument();
  });

  it('opens the hamburger menu and closes it after choosing a destination', async () => {
    const user = userEvent.setup();
    const originalWidth = window.innerWidth;
    window.innerWidth = 390;
    window.dispatchEvent(new Event('resize'));
    const { container } = renderAdmin();

    const toggle = container.querySelector('button[aria-controls="mobile-navigation"]')!;
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(nav.querySelector('button')).toBeInTheDocument();

    await user.click(within(nav).getByRole('link', { name: 'User management' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    window.innerWidth = originalWidth;
    window.dispatchEvent(new Event('resize'));
  });
});

describe('Control Panel', () => {
  it('shows a loading state, then the operational fleet card and the counters', async () => {
    renderAdmin();
    expect(screen.getByRole('status')).toHaveTextContent('Loading fleet…');

    // The seed has an open order on one tractor and another on one trailer.
    const fleet = (await screen.findByText('Active operational fleet')).closest('li')!;
    expect(fleet).toHaveTextContent('9 / 10');
    expect(within(fleet).getByText(/90% operational/)).toBeInTheDocument();
    expect(within(fleet).getByText(/10 Tractor units/)).toBeInTheDocument();
    expect(within(fleet).getByText(/11 Trailers \(Tankers\)/)).toBeInTheDocument();
    expect(within(fleet).getByText('1 in Maintenance')).toBeInTheDocument();
    expect(within(fleet).getByText('1 Immobilized')).toBeInTheDocument();
    expect(within(fleet).getByText('10 Cryogenic Trailers OK')).toBeInTheDocument();

    expect(within(card('Active Service Orders')).getByText('2')).toBeInTheDocument();
    expect(within(card('Drivers on route')).getByText('4')).toBeInTheDocument();
  });

  it('keeps tractors and trailers together in one card, not in separate ones', async () => {
    renderAdmin();
    await screen.findByText('Active operational fleet');
    expect(screen.getAllByRole('heading', { level: 2, name: /fleet/i })).toHaveLength(1);
    expect(screen.queryByText('Tractor units')).not.toBeInTheDocument();
    expect(screen.queryByText('Trailers')).not.toBeInTheDocument();
  });

  it('puts New Service Order on the right of the title, in the same row', async () => {
    renderAdmin();
    const heading = await screen.findByRole('heading', { level: 1, name: 'Control Panel' });
    const row = heading.closest('header')!;
    const button = within(row).getByRole('button', { name: 'New Service Order' });
    expect(row.lastElementChild).toContainElement(button);
  });

  it('shows a WhatsApp link to maintenance when a contact number is configured', async () => {
    const base = createMockFleetService({ delayMs: 0 });
    const service: FleetService = {
      ...base,
      async getFleet(companyId) {
        return {
          ...(await base.getFleet(companyId)),
          maintenanceContacts: [
            { id: 'maintenance-1', name: 'Urea Maintenance', phone: '5511999990008' },
          ],
        };
      },
    };
    renderAdmin({ service });
    const link = await screen.findByRole('link', { name: 'Message Urea Maintenance on WhatsApp' });

    expect(link).toHaveAttribute(
      'href',
      expect.stringMatching(/^https:\/\/wa\.me\/5511999990008\?text=/),
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('shows an error with a retry that loads the fleet', async () => {
    const user = userEvent.setup();
    const ok = createMockFleetService({ delayMs: 0 });
    const getFleet = vi.fn<FleetService['getFleet']>().mockRejectedValueOnce(new Error('down'));
    getFleet.mockImplementation(ok.getFleet);

    renderAdmin({ service: { ...ok, getFleet } });
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not load the fleet data.');

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Active operational fleet')).toBeInTheDocument();
  });

  it('lists every driver with plates, destination and status', async () => {
    renderAdmin();
    const row = (await screen.findByRole('rowheader', { name: 'Marcos Peña' })).closest('tr')!;
    expect(within(row).getByText('WMA-8422')).toBeInTheDocument();
    expect(within(row).getByText('CQA-1021')).toBeInTheDocument();
    expect(within(row).getByText('Hospital Central, São Paulo')).toBeInTheDocument();
    expect(within(row).getByText('On route')).toBeInTheDocument();
    const table = row.closest('table')!;
    expect(within(table).getAllByRole('row')).toHaveLength(9); // header + 8 drivers
  });
});
