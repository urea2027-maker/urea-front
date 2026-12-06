import { act, render, screen } from '@testing-library/react';
import type { CompanyId } from '@/shared/company/companies';
import { createMockFleetService } from '../services/mockFleetService';
import { FleetProvider } from './FleetProvider';
import { useFleet } from './useFleet';

function DriverCount() {
  const { state } = useFleet();
  return (
    <p>{state.status === 'ready' ? `drivers: ${state.fleet.drivers.length}` : state.status}</p>
  );
}

function OpenOrders() {
  const { state, releaseServiceOrder } = useFleet();
  if (state.status !== 'ready') return <p>{state.status}</p>;
  const open = state.fleet.serviceOrders.filter((o) => o.status !== 'released');
  return (
    <>
      <p>open: {open.length}</p>
      <button onClick={() => void releaseServiceOrder('OS-4921', { notes: 'Listo' })}>
        release
      </button>
    </>
  );
}

describe('FleetProvider', () => {
  it('replaces the order in its state when it is released', async () => {
    render(
      <FleetProvider service={createMockFleetService({ delayMs: 0 })} companyId="white-martins">
        <OpenOrders />
      </FleetProvider>,
    );
    expect(await screen.findByText('open: 2')).toBeInTheDocument();

    await act(async () => screen.getByRole('button', { name: 'release' }).click());

    expect(await screen.findByText('open: 1')).toBeInTheDocument();
  });

  it('requests the fleet of its company only', async () => {
    const service = createMockFleetService({ delayMs: 0 });
    const getFleet = vi.spyOn(service, 'getFleet');

    render(
      <FleetProvider service={service} companyId="white-martins">
        <DriverCount />
      </FleetProvider>,
    );

    expect(await screen.findByText('drivers: 8')).toBeInTheDocument();
    expect(getFleet).toHaveBeenCalledExactlyOnceWith('white-martins');
  });

  it('shows nothing from the previous company while another one loads', async () => {
    const service = createMockFleetService({
      delayMs: 0,
      data: { 'white-martins': { tractors: [], trailers: [], serviceOrders: [], drivers: [], maintenanceContacts: [] } },
    });
    const other = 'other-co' as CompanyId; // a second tenant, not registered in the UI yet

    const { rerender } = render(
      <FleetProvider service={createMockFleetService({ delayMs: 0 })} companyId="white-martins">
        <DriverCount />
      </FleetProvider>,
    );
    expect(await screen.findByText('drivers: 8')).toBeInTheDocument();

    rerender(
      <FleetProvider service={service} companyId={other}>
        <DriverCount />
      </FleetProvider>,
    );
    expect(screen.queryByText('drivers: 8')).not.toBeInTheDocument();
    expect(await screen.findByText('drivers: 0')).toBeInTheDocument();
  });
});
