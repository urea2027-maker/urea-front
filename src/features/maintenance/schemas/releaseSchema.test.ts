import { NOTES_MAX_LENGTH, releaseSchema } from './releaseSchema';

const messageOf = (notes: string) => {
  const result = releaseSchema.safeParse({ notes });
  return result.success ? null : result.error.issues[0]?.message;
};

describe('releaseSchema', () => {
  it('asks for the description of the work', () => {
    expect(messageOf('')).toBe('notesRequired');
    expect(messageOf('   ')).toBe('notesRequired');
  });

  it('accepts a description up to the limit and trims it', () => {
    expect(releaseSchema.parse({ notes: '  Cambio de válvula  ' }).notes).toBe('Cambio de válvula');
    expect(messageOf('x'.repeat(NOTES_MAX_LENGTH))).toBeNull();
    expect(messageOf('x'.repeat(NOTES_MAX_LENGTH + 1))).toBe('notesTooLong');
  });
});
