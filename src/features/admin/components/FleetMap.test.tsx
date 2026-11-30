import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test/renderAdmin';

const STATUS_PATTERN = /: (On route|Stopped|Temporarily|Unassigned)/;
const markers = () => screen.queryAllByRole('button', { name: STATUS_PATTERN });

describe('GPS map', () => {
  it('shows one marker per driver, with the status as text, and a legend', async () => {
    renderAdmin();
    expect(await screen.findByRole('button', { name: 'Marcos Peña: On route' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Lucas Alencar: Stopped (with SO)' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Diego Prado: Temporarily stopped' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Juliana Valente: Unassigned' })).toBeVisible();
    expect(screen.getByRole('list', { name: 'Map legend' })).toBeInTheDocument();
    expect(markers()).toHaveLength(8);
  });

  it('colors markers by operational status', async () => {
    renderAdmin();
    await screen.findByRole('button', { name: 'Marcos Peña: On route' });
    const marker = (name: string) => screen.getByRole('button', { name });
    expect(marker('Marcos Peña: On route')).toHaveAttribute('data-status', 'on_route');
    expect(marker('Lucas Alencar: Stopped (with SO)')).toHaveAttribute('data-status', 'stopped_os');
    expect(marker('Diego Prado: Temporarily stopped')).toHaveAttribute(
      'data-status',
      'stopped_temp',
    );
  });

  it('has no driver filter of its own', async () => {
    renderAdmin();
    await screen.findByRole('button', { name: 'Marcos Peña: On route' });
    expect(screen.queryByRole('group', { name: 'Filter drivers' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Marcos Peña' })).not.toBeInTheDocument();
  });

  it('shows one driver at a time from the checkboxes of the table', async () => {
    const user = userEvent.setup();
    renderAdmin();
    await screen.findByRole('button', { name: 'Marcos Peña: On route' });

    await user.click(screen.getByRole('checkbox', { name: 'Show Marcos Peña on the map' }));
    expect(markers()).toHaveLength(7);
    expect(screen.queryByRole('button', { name: 'Marcos Peña: On route' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Show Marcos Peña on the map' }));
    expect(screen.getByRole('button', { name: 'Marcos Peña: On route' })).toBeVisible();
    expect(markers()).toHaveLength(8);
  });

  it('shows all drivers at once, or none, with the select-all checkbox', async () => {
    const user = userEvent.setup();
    renderAdmin();
    await screen.findByRole('button', { name: 'Marcos Peña: On route' });
    const all = screen.getByRole('checkbox', { name: 'Show all drivers on the map' });
    expect(all).toBeChecked();

    await user.click(all);
    expect(markers()).toHaveLength(0);
    expect(screen.getByText(/No drivers selected/)).toBeInTheDocument();
    expect(all).not.toBeChecked();

    // Back to a single driver: the select-all checkbox shows the mixed state.
    await user.click(screen.getByRole('checkbox', { name: 'Show Thiago Silva on the map' }));
    expect(markers()).toHaveLength(1);
    expect(all).toBePartiallyChecked();

    await user.click(all);
    expect(markers()).toHaveLength(8);
    expect(all).toBeChecked();
  });

  it('opens the driver card from a marker', async () => {
    const user = userEvent.setup();
    renderAdmin();
    await user.click(await screen.findByRole('button', { name: 'Juliana Valente: Unassigned' }));
    const card = screen.getByRole('region', { name: 'Driver card' });
    expect(within(card).getByText('Juliana Valente')).toBeInTheDocument();
  });
});
