import type { CompanyId } from '@/shared/company/companies';
import type { Driver, FleetAssignmentUpdate, FleetSnapshot, NewServiceOrder, ReleaseInput, ServiceOrder } from '../types';

/** Contract every fleet backend adapter must fulfil (mock today, urea-back later). */
export interface FleetService {
  /** Fleet of one company; a company never sees the data of another. */
  getFleet(companyId: CompanyId): Promise<FleetSnapshot>;
  /** Mock-only cache synchronization after the dispatch service has saved the assignment. */
  applyDispatchAssignment?(companyId: CompanyId, assignment: FleetAssignmentUpdate): void;
  /** Schedules (or changes) the destination of a driver. It never creates a Service Order. */
  assignDestination(companyId: CompanyId, driverId: string, destination: string): Promise<Driver>;
  /** Registers an incident that stops a unit: the order starts Pending, reported now. */
  createServiceOrder(companyId: CompanyId, input: NewServiceOrder): Promise<ServiceOrder>;
  /**
   * Closes an open order: stores the work description and the optional photo, releases the unit and
   * notifies the driver and the administrator. Rejects with `not_found`, or `invalid` when the order
   * was already released.
   */
  releaseServiceOrder(
    companyId: CompanyId,
    orderId: string,
    input: ReleaseInput,
  ): Promise<ServiceOrder>;
}
