import type {
  CreateDispatchAssignment,
  DispatchAssignment,
  DispatchAssignmentOverview,
} from '../types';

export interface DispatchAssignmentService {
  getOverview(): Promise<DispatchAssignmentOverview>;
  create(input: CreateDispatchAssignment): Promise<DispatchAssignment>;
}
