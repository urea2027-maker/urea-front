import { useContext } from 'react';
import { FleetContext, type FleetContextValue } from './fleetContext';

export function useFleet(): FleetContextValue {
  const ctx = useContext(FleetContext);
  if (!ctx) throw new Error('useFleet must be used inside <FleetProvider>');
  return ctx;
}
