import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FleetUnitError } from './fleetUnitError';
import { renderAdmin } from '@/test/renderAdmin';
import { createMockFleetUnitService } from './services/mockFleetUnitService';
import type { FleetUnitService } from './services/fleetUnitService';

describe('Fleet management', () => {
  it('lists registered units in the admin-only navigation', async () => {
    renderAdmin({ route: '/admin/fleets', fleetUnitService: createMockFleetUnitService() });

    expect(await screen.findByRole('heading', { level: 1, name: 'Fleet management' })).toBeVisible();
    expect(await screen.findByRole('row', { name: /WMA-8422 CQA-1021 Volvo FH-540/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fleet management' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('creates and edits a unit, rejects duplicate plates, and deletes only after confirmation', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/fleets', fleetUnitService: createMockFleetUnitService() });
    await screen.findByRole('heading', { level: 1, name: 'Fleet management' });

    await user.click(screen.getByRole('button', { name: 'Register fleet' }));
    fireEvent.change(screen.getByLabelText('Tractor plate'), { target: { value: 'wma-1000' } });
    fireEvent.change(screen.getByLabelText('Trailer plate'), { target: { value: 'cqa-1000' } });
    fireEvent.change(screen.getByLabelText('Vehicle/unit model'), { target: { value: 'Volvo FH' } });
    await user.click(screen.getByRole('button', { name: 'Save fleet' }));

    const row = await screen.findByRole('row', { name: /WMA-1000 CQA-1000 Volvo FH/ });
    await user.click(within(row).getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Tractor plate'), { target: { value: 'WMA-8422' } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The plate is already in use or the unit is assigned and cannot be changed.',
    );
    fireEvent.change(screen.getByLabelText('Tractor plate'), { target: { value: 'WMA-1001' } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    const updatedRow = await screen.findByRole('row', { name: /WMA-1001 CQA-1000 Volvo FH/ });
    await user.click(within(updatedRow).getByRole('button', { name: 'Delete fleet with tractor WMA-1001' }));
    expect(screen.getByText('Both plates will be released. This action can\'t be undone.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('row', { name: /WMA-1001 CQA-1000 Volvo FH/ })).toBeInTheDocument();

    await user.click(within(updatedRow).getByRole('button', { name: 'Delete fleet with tractor WMA-1001' }));
    await user.click(screen.getByRole('button', { name: 'Delete permanently' }));
    expect(screen.queryByRole('row', { name: /WMA-1001 CQA-1000 Volvo FH/ })).not.toBeInTheDocument();
  });

  it('requires all fields and different valid plates', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/fleets', fleetUnitService: createMockFleetUnitService() });
    await screen.findByRole('heading', { level: 1, name: 'Fleet management' });
    await user.click(screen.getByRole('button', { name: 'Register fleet' }));
    await user.click(screen.getByRole('button', { name: 'Save fleet' }));
    expect(screen.getAllByText('Complete this field.')).toHaveLength(3);

    fireEvent.change(screen.getByLabelText('Tractor plate'), { target: { value: 'SAME-1' } });
    fireEvent.change(screen.getByLabelText('Trailer plate'), { target: { value: 'SAME-1' } });
    await user.click(screen.getByRole('button', { name: 'Save fleet' }));
    expect(screen.getByText('The tractor and trailer plates must be different.')).toBeVisible();
  });

  it('shows a list error and retries the request', async () => {
    const user = userEvent.setup();
    const mock = createMockFleetUnitService();
    let firstAttempt = true;
    const service: FleetUnitService = {
      ...mock,
      async list() {
        if (firstAttempt) {
          firstAttempt = false;
          throw new FleetUnitError('network');
        }
        return mock.list();
      },
    };
    renderAdmin({ route: '/admin/fleets', fleetUnitService: service });
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't connect. Try again.");
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('row', { name: /WMA-8422 CQA-1021 Volvo FH-540/ })).toBeInTheDocument();
  });
});
