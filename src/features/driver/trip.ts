import { isOrderActive, type ProblemType, type ServiceUnit } from '@/features/fleet';
import type {
  DepartureBlocker,
  DriverTrip,
  InspectionAnswers,
  InspectionItemId,
  NewDriverServiceOrder,
} from './types';

/** Speed above this value is an excess: red alert and a record in the system. */
export const SPEED_LIMIT_KMH = 80;

/** A GPS position this close to the destination counts as arrived. */
export const ARRIVAL_RADIUS_METERS = 150;

/** Why the unit cannot leave; empty means it is cleared to depart. */
export function departureBlockers(trip: DriverTrip): DepartureBlocker[] {
  const blockers: DepartureBlocker[] = [];
  if (trip.inspection.status !== 'completed') blockers.push('inspection_pending');
  if (trip.serviceOrders.some(isOrderActive)) blockers.push('open_service_order');
  return blockers;
}

/** Unit and problem a failing item points at, used to pre-fill the Service Order. */
const ITEM_FINDING: Record<InspectionItemId, { unit: ServiceUnit; problem: ProblemType }> = {
  exterior: { unit: 'tractor', problem: 'mechanical' },
  tires: { unit: 'both', problem: 'mechanical' },
  fluids: { unit: 'tractor', problem: 'mechanical' },
  lights: { unit: 'both', problem: 'mechanical' },
  brakes: { unit: 'both', problem: 'mechanical' },
  trailerCargo: { unit: 'trailer', problem: 'trailer' },
  documents: { unit: 'both', problem: 'documentation' },
};

const PROBLEM_PRIORITY: ProblemType[] = ['mechanical', 'trailer', 'documentation', 'other'];

/** Suggested unit and problem for the items marked "Observation"; empty when there are none. */
export function orderDefaultsFor(
  answers: Partial<Record<InspectionItemId, string | null>>,
): Partial<Pick<NewDriverServiceOrder, 'unit' | 'problem'>> {
  const findings = (Object.keys(ITEM_FINDING) as InspectionItemId[])
    .filter((item) => answers[item] === 'observation')
    .map((item) => ITEM_FINDING[item]);
  if (findings.length === 0) return {};

  const tractor = findings.some((f) => f.unit !== 'trailer');
  const trailer = findings.some((f) => f.unit !== 'tractor');
  return {
    unit: tractor && trailer ? 'both' : tractor ? 'tractor' : 'trailer',
    problem: PROBLEM_PRIORITY.find((p) => findings.some((f) => f.problem === p)),
  };
}

export const allConforming = (answers: InspectionAnswers): boolean =>
  Object.values(answers).every((result) => result === 'conforming');
