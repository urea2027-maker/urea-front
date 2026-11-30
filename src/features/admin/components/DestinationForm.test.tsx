import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test/renderAdmin';
import { DESTINATION_MAX_LENGTH, FleetError, type FleetService } from '@/features/fleet';
import { createMockFleetService } from '@/features/fleet/services/mockFleetService';

async function openCard(service: FleetService, driver: string) {
  const user = userEvent.setup();
  renderAdmin({ service });
  await user.click(await screen.findByRole('button', { name: `View card of ${driver}` }));
  return { user, card: screen.getByRole('region', { name: 'Driver card' }) };
}

describe('destination form', () => {
  it('requires a destination and keeps the current one', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    const assign = vi.spyOn(service, 'assignDestination');
    const { user, card } = await openCard(service, 'Marcos Peña');

    await user.clear(within(card).getByLabelText('Assign destination'));
    await user.click(within(card).getByRole('button', { name: 'Assign destination' }));

    expect(await within(card).findByText('Enter a destination.')).toBeInTheDocument();
    expect(within(card).getByLabelText('Assign destination')).toBeInvalid();
    expect(assign).not.toHaveBeenCalled();
    expect(within(card).getByText('Hospital Central, São Paulo')).toBeInTheDocument();
  });

  it('rejects a destination that is too long', async () => {
    const { user, card } = await openCard(
      createMockFleetService({ delayMs: 0 }),
      'Juliana Valente',
    );

    await user.click(within(card).getByLabelText('Assign destination'));
    await user.paste('x'.repeat(DESTINATION_MAX_LENGTH + 1));
    await user.click(within(card).getByRole('button', { name: 'Assign destination' }));

    expect(
      await within(card).findByText(
        `The destination cannot exceed ${DESTINATION_MAX_LENGTH} characters.`,
      ),
    ).toBeInTheDocument();
  });

  it('is disabled, with an explanation, while an open Service Order blocks the unit', async () => {
    const { card } = await openCard(createMockFleetService({ delayMs: 0 }), 'Lucas Alencar');

    expect(within(card).getByLabelText('Assign destination')).toBeDisabled();
    expect(within(card).getByRole('button', { name: 'Assign destination' })).toBeDisabled();
    expect(
      within(card).getByText(/open Service Order\. A destination cannot be assigned/),
    ).toBeInTheDocument();
  });

  it('shows the error when saving fails and does not change the destination', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    vi.spyOn(service, 'assignDestination').mockRejectedValue(new FleetError('network'));
    const { user, card } = await openCard(service, 'Juliana Valente');

    await user.type(within(card).getByLabelText('Assign destination'), 'Campinas');
    await user.click(within(card).getByRole('button', { name: 'Assign destination' }));

    expect(await within(card).findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(within(card).getByText('No scheduled destination')).toBeInTheDocument();
    expect(within(card).queryByText('Destination updated.')).not.toBeInTheDocument();
  });

  it('prevents double submission while saving', async () => {
    const service = createMockFleetService({ delayMs: 50 });
    const assign = vi.spyOn(service, 'assignDestination');
    const { user, card } = await openCard(service, 'Juliana Valente');

    await user.type(within(card).getByLabelText('Assign destination'), 'Campinas');
    await user.click(within(card).getByRole('button', { name: 'Assign destination' }));
    expect(within(card).getByRole('button', { name: 'Saving…' })).toBeDisabled();
    expect(await within(card).findByText('Destination updated.')).toBeInTheDocument();
    expect(assign).toHaveBeenCalledTimes(1);
  });
});
