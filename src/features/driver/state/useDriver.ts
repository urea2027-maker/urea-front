import { useContext } from 'react';
import { DriverContext, type DriverContextValue } from './driverContext';

export function useDriver(): DriverContextValue {
  const ctx = useContext(DriverContext);
  if (!ctx) throw new Error('useDriver must be used inside <DriverProvider>');
  return ctx;
}
