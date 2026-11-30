import { z } from 'zod';

/** Messages are i18n keys under `admin:serviceOrder.validation.*`, translated by the form. */
export const serviceOrderSchema = z.object({
  driverId: z.string().min(1, 'driverRequired'),
  unit: z.enum(['tractor', 'trailer', 'both'], 'unitRequired'),
  problem: z.enum(['mechanical', 'trailer', 'documentation', 'other'], 'problemRequired'),
});

export type ServiceOrderFormValues = z.infer<typeof serviceOrderSchema>;
