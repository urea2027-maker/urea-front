import { z } from 'zod';
import { NOTES_MAX_LENGTH } from './inspectionSchema';

/** Messages are i18n keys under `driver:serviceOrder.validation.*`, translated by the form. */
export const driverOrderSchema = z.object({
  unit: z.enum(['tractor', 'trailer', 'both'], 'unitRequired'),
  problem: z.enum(['mechanical', 'trailer', 'documentation', 'other'], 'problemRequired'),
  description: z
    .string()
    .trim()
    .min(1, 'descriptionRequired')
    .max(NOTES_MAX_LENGTH, 'descriptionTooLong'),
});

export type DriverOrderFormValues = z.infer<typeof driverOrderSchema>;
