import { z } from 'zod';

export const DESTINATION_MAX_LENGTH = 80;

/** Messages are i18n keys under `admin:destination.validation.*`, translated by the form. */
export const destinationSchema = z.object({
  destination: z.string().trim().min(1, 'required').max(DESTINATION_MAX_LENGTH, 'tooLong'),
});

export type DestinationFormValues = z.infer<typeof destinationSchema>;
