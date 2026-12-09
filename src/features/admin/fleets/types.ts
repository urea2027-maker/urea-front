export interface FleetUnit {
  id: string;
  tractorPlate: string;
  trailerPlate: string;
  model: string;
  assignedDriverId?: string | null;
}

export interface SaveFleetUnit {
  tractorPlate: string;
  trailerPlate: string;
  model: string;
}
