import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test/renderAdmin';
import { createMockUserManagementService } from './services/mockUserManagementService';

describe('User management', () => {
  it('lists users and prevents deleting the signed-in administrator', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/users', usersService: createMockUserManagementService() });

    expect(await screen.findByRole('heading', { level: 1, name: 'User management' })).toBeVisible();
    const ownRow = await screen.findByRole('row', { name: /demo@urea\.com/ });
    expect(within(ownRow).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'User management' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await user.type(
      screen.getByRole('searchbox', { name: 'Search users' }),
      'maintenance@urea.com',
    );
    expect(screen.getByText('Maintenance Urea')).toBeInTheDocument();
    expect(screen.queryByText('Driver Urea')).not.toBeInTheDocument();
  });

  it('creates, edits and deletes an account only after confirmation', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/users', usersService: createMockUserManagementService() });
    await screen.findByRole('heading', { level: 1, name: 'User management' });

    await user.click(screen.getByRole('button', { name: 'Create user' }));
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Taylor' } });
    fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'User' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'taylor@example.com' } });
    fireEvent.change(screen.getByLabelText('International phone number'), { target: { value: '573001234567' } });
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'maintenance' } });
    await user.click(screen.getByRole('button', { name: 'Create and invite' }));

    const createdRow = await screen.findByRole('row', { name: /taylor@example\.com/ });
    expect(within(createdRow).getByText('Taylor User')).toBeInTheDocument();
    expect(within(createdRow).getByText('Maintenance')).toBeInTheDocument();

    await user.click(within(createdRow).getByRole('button', { name: 'Edit' }));
    const editDialog = screen.getByRole('dialog', { name: 'Edit user' });
    const firstName = within(editDialog).getByLabelText('First name');
    fireEvent.change(firstName, { target: { value: 'Taylor-Rose' } });
    await user.click(within(editDialog).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Taylor-Rose User')).toBeInTheDocument();

    const updatedRow = screen.getByRole('row', { name: /taylor@example\.com/ });
    await user.click(within(updatedRow).getByRole('button', { name: 'Delete Taylor-Rose User' }));
    expect(screen.getByText("This action is permanent and can't be undone.")).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Cancel$/ }));
    expect(screen.getByRole('row', { name: /taylor@example\.com/ })).toBeInTheDocument();

    await user.click(within(updatedRow).getByRole('button', { name: 'Delete Taylor-Rose User' }));
    await user.click(screen.getByRole('button', { name: 'Delete permanently' }));
    expect(screen.queryByRole('row', { name: /taylor@example\.com/ })).not.toBeInTheDocument();
  });

  it('shows client-side validation before creating a user', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/users', usersService: createMockUserManagementService() });
    await screen.findByRole('heading', { level: 1, name: 'User management' });
    await user.click(screen.getByRole('button', { name: 'Create user' }));
    await user.click(screen.getByRole('button', { name: 'Create and invite' }));
    expect(await screen.findAllByText('Complete this field.')).toHaveLength(3);
    expect(
      screen.getByText('Use 8 to 15 digits including the country code, without a plus sign.'),
    ).toBeVisible();
  });
});
