import { z } from 'zod';

export const NOTES_MAX_LENGTH = 500;

const result = z.enum(['conforming', 'observation'], 'answerRequired');

/** Messages are i18n keys under `driver:inspection.validation.*`, translated by the form. */
export const inspectionSchema = z.object({
  exterior: result,
  tires: result,
  fluids: result,
  lights: result,
  brakes: result,
  trailerCargo: result,
  documents: result,
  notes: z.string().trim().max(NOTES_MAX_LENGTH, 'notesTooLong'),
});

export type InspectionFormValues = z.infer<typeof inspectionSchema>;
