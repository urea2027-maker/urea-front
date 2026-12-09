import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test/renderAdmin';
import { createMockDispatchAssignmentService } from './services/mockDispatchAssignmentService';

describe('Dispatch assignments', () => {
  it('loads the admin page and creates a dispatch that feeds the assignment list', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/assignments' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Dispatch assignments' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Dispatch assignments' })).toHaveAttribute('aria-current', 'page');
    expect(await screen.findByText('There are no assigned dispatches.')).toBeVisible();
    const createButton = screen.getByRole('button', { name: 'New assignment' });
    await waitFor(() => expect(createButton).toBeEnabled());
    await user.click(createButton);

    const dialog = screen.getByRole('dialog', { name: 'Create dispatch assignment' });
    fireEvent.change(within(dialog).getByLabelText('Driver user'), { target: { value: 'driver-user' } });
    fireEvent.change(within(dialog).getByLabelText('Registered unit'), { target: { value: 'fleet-demo-2' } });
    fireEvent.change(within(dialog).getByLabelText('Origin name'), { target: { value: 'Campinas base' } });
    fireEvent.change(within(dialog).getByLabelText('Origin address'), { target: { value: 'Central Road 10' } });
    fireEvent.change(within(dialog).getByLabelText('Origin latitude'), { target: { value: '-22.91' } });
    fireEvent.change(within(dialog).getByLabelText('Origin longitude'), { target: { value: '-47.06' } });
    fireEvent.change(within(dialog).getByLabelText('Destination name'), { target: { value: 'Central Hospital' } });
    fireEvent.change(within(dialog).getByLabelText('Destination address'), { target: { value: 'North Avenue 20' } });
    fireEvent.change(within(dialog).getByLabelText('Destination latitude'), { target: { value: '-23.55' } });
    fireEvent.change(within(dialog).getByLabelText('Destination longitude'), { target: { value: '-46.63' } });
    fireEvent.change(within(dialog).getByLabelText('Product or cargo'), { target: { value: 'Liquid oxygen' } });
    await user.click(within(dialog).getByRole('button', { name: 'Issue dispatch' }));

    expect(await screen.findByRole('status')).toHaveTextContent(/Dispatch HD-/);
    const row = await screen.findByRole('row', { name: /Driver Urea.*WMA-9104.*Campinas base.*Central Hospital.*Liquid oxygen/ });
    expect(within(row).getByText('Ready to depart')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Control Panel' }));
    const fleetRow = await screen.findByRole('row', { name: /Driver Urea/ });
    expect(within(fleetRow).getByText('Assigned (awaiting departure)')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Fleet management' }));
    const unitRow = await screen.findByRole('row', { name: /WMA-9104 CQA-0881 Scania R450/ });
    expect(within(unitRow).getByText('Assigned to a driver')).toBeInTheDocument();
    expect(within(unitRow).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('validates required dispatch data and coordinate ranges before saving', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/assignments', dispatchAssignmentService: createMockDispatchAssignmentService() });
    await screen.findByRole('heading', { level: 1, name: 'Dispatch assignments' });
    const createButton = screen.getByRole('button', { name: 'New assignment' });
    await waitFor(() => expect(createButton).toBeEnabled());
    await user.click(createButton);
    const dialog = screen.getByRole('dialog', { name: 'Create dispatch assignment' });
    await user.click(within(dialog).getByRole('button', { name: 'Issue dispatch' }));
    expect(within(dialog).getAllByText('Complete this field.')).toHaveLength(5);
    expect(within(dialog).getAllByText(/Enter valid coordinates/)).toHaveLength(4);

    fireEvent.change(within(dialog).getByLabelText('Origin name'), { target: { value: 'Base' } });
    fireEvent.change(within(dialog).getByLabelText('Origin address'), { target: { value: 'Road 1' } });
    fireEvent.change(within(dialog).getByLabelText('Origin latitude'), { target: { value: '91' } });
    fireEvent.change(within(dialog).getByLabelText('Origin longitude'), { target: { value: '-47' } });
    fireEvent.change(within(dialog).getByLabelText('Destination name'), { target: { value: 'Plant' } });
    fireEvent.change(within(dialog).getByLabelText('Destination address'), { target: { value: 'Road 2' } });
    fireEvent.change(within(dialog).getByLabelText('Destination latitude'), { target: { value: '-23' } });
    fireEvent.change(within(dialog).getByLabelText('Destination longitude'), { target: { value: '-46' } });
    fireEvent.change(within(dialog).getByLabelText('Product or cargo'), { target: { value: 'Oxygen' } });
    await user.click(within(dialog).getByRole('button', { name: 'Issue dispatch' }));
    expect(within(dialog).getByText(/Enter valid coordinates/)).toBeVisible();
  });
});
