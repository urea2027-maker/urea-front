import { z } from 'zod';

export const NOTES_MAX_LENGTH = 500;

/** Messages are i18n keys under `maintenance:release.validation.*`, translated by the form. */
export const releaseSchema = z.object({
  notes: z.string().trim().min(1, 'notesRequired').max(NOTES_MAX_LENGTH, 'notesTooLong'),
});

export type ReleaseFormValues = z.infer<typeof releaseSchema>;
