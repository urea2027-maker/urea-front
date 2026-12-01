import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMockFleetService } from '@/features/fleet/services/mockFleetService';
import { renderMaintenance } from '@/test/renderMaintenance';

describe('Maintenance module: photo when opening a Service Order by hand', () => {
  it('stores the photo and shows it in the sheet of the new order', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    const user = userEvent.setup();
    renderMaintenance({ service });
    await user.click(await screen.findByRole('button', { name: 'OPEN SERVICE ORDER' }));

    const dialog = screen.getByRole('dialog', { name: 'New Service Order' });
    await user.selectOptions(within(dialog).getByLabelText('Driver'), 'Marcos Peña');
    await user.selectOptions(within(dialog).getByLabelText('Affected unit'), 'Tractor unit');
    await user.selectOptions(within(dialog).getByLabelText('Problem type'), 'Mechanical failure');
    await user.upload(
      within(dialog).getByLabelText('Take photo of the failure', { selector: 'input' }),
      new File([new Uint8Array(4)], 'fail.png', { type: 'image/png' }),
    );
    await within(dialog).findByRole('img', { name: 'Preview of the attached photo' });
    await user.click(within(dialog).getByRole('button', { name: 'Create service order' }));
    await user.click(await within(dialog).findByRole('button', { name: 'Close' }));

    await user.click(screen.getByRole('button', { name: 'View sheet of order OS-4922' }));
    const sheet = screen.getByRole('region', { name: 'Service Order OS-4922' });
    expect(within(sheet).getByRole('img', { name: 'Photo of the failure' })).toHaveAttribute(
      'src',
      expect.stringMatching(/^data:image\/png/),
    );
  });
});
