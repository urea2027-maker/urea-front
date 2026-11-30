import { render, screen } from '@testing-library/react';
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

describe('FleetProvider', () => {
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
      data: { 'white-martins': { tractors: [], trailers: [], serviceOrders: [], drivers: [] } },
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
