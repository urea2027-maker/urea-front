import type { ServiceOrder } from '@/features/fleet';
import type { CompanyId } from '@/shared/company/companies';
import type {
  ArrivalSource,
  DriverTrip,
  InspectionSubmission,
  NewDriverServiceOrder,
  SpeedViolation,
} from '../types';
import type { TelemetryRecord } from './telemetryService';

/**
 * Contract every driver backend adapter must fulfil (mock today, urea-back later). Every change
 * returns the updated trip, so the screen never has to guess what the rules decided.
 */
export interface DriverService {
  /** Trip of one driver of one company; a company never sees the data of another. */
  getTrip(companyId: CompanyId, driverId: string): Promise<DriverTrip>;
  /** Completes the inspection. Rejects with `invalid` unless every item is conforming. */
  submitInspection(
    companyId: CompanyId,
    driverId: string,
    submission: InspectionSubmission,
  ): Promise<DriverTrip>;
  /** Registers a problem: the order starts Pending, the unit is blocked and a trip in progress stops. */
  openServiceOrder(
    companyId: CompanyId,
    driverId: string,
    input: NewDriverServiceOrder,
  ): Promise<{ trip: DriverTrip; order: ServiceOrder }>;
  /** Records the departure and starts tracking. Rejects with `blocked` while the unit cannot leave. */
  startTrip(companyId: CompanyId, driverId: string): Promise<DriverTrip>;
  /**
   * Registers the arrival at the destination (by the driver or by the GPS) and stops tracking.
   * Rejects with `invalid` unless the trip is in progress; asking again once arrived is harmless.
   */
  confirmArrival(
    companyId: CompanyId,
    driverId: string,
    source: ArrivalSource,
  ): Promise<DriverTrip>;
  /** Registers the unloading and leaves the driver waiting for the next trip. Needs the arrival first (`invalid`). */
  confirmUnload(companyId: CompanyId, driverId: string): Promise<DriverTrip>;
  /** Records one excess of the speed limit. */
  recordSpeedViolation(
    companyId: CompanyId,
    driverId: string,
    violation: SpeedViolation,
  ): Promise<void>;
  /** Sends real GPS samples to the company fleet. */
  sendTelemetry(companyId: CompanyId, driverId: string, samples: TelemetryRecord[]): Promise<void>;
}
