import { driverOrderSchema } from './driverOrderSchema';
import { inspectionSchema, NOTES_MAX_LENGTH } from './inspectionSchema';

const answers = {
  exterior: 'conforming',
  tires: 'conforming',
  fluids: 'conforming',
  lights: 'conforming',
  brakes: 'conforming',
  trailerCargo: 'conforming',
  documents: 'conforming',
  notes: '',
};

const tooLong = 'x'.repeat(NOTES_MAX_LENGTH + 1);

const messagesOf = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe('inspectionSchema', () => {
  it('accepts every item answered, with or without notes', () => {
    expect(inspectionSchema.safeParse(answers).success).toBe(true);
    const withObservation = { ...answers, tires: 'observation', notes: 'Flat tire' };
    expect(inspectionSchema.safeParse(withObservation).success).toBe(true);
  });

  it('asks for an answer on each item that is missing', () => {
    const result = inspectionSchema.safeParse({ ...answers, brakes: null, lights: undefined });
    expect(messagesOf(result)).toEqual(['answerRequired', 'answerRequired']);
  });

  it('rejects an answer that is not one of the two options', () => {
    expect(inspectionSchema.safeParse({ ...answers, exterior: 'maybe' }).success).toBe(false);
  });

  it('limits the notes', () => {
    expect(messagesOf(inspectionSchema.safeParse({ ...answers, notes: tooLong }))).toEqual([
      'notesTooLong',
    ]);
  });
});

describe('driverOrderSchema', () => {
  const valid = { unit: 'tractor', problem: 'mechanical', description: 'Oil leak' };

  it('accepts a complete report and trims the description', () => {
    const result = driverOrderSchema.safeParse({ ...valid, description: '  Oil leak  ' });
    expect(result.data?.description).toBe('Oil leak');
  });

  it.each([
    [{ unit: '' }, 'unitRequired'],
    [{ problem: '' }, 'problemRequired'],
    [{ description: '   ' }, 'descriptionRequired'],
    [{ description: tooLong }, 'descriptionTooLong'],
  ])('rejects %j with %s', (override, message) => {
    expect(messagesOf(driverOrderSchema.safeParse({ ...valid, ...override }))).toEqual([message]);
  });
});
