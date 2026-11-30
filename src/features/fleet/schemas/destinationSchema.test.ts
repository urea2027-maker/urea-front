import { DESTINATION_MAX_LENGTH, destinationSchema } from './destinationSchema';

describe('destinationSchema', () => {
  it('accepts a destination and trims it', () => {
    const result = destinationSchema.safeParse({ destination: '  Planta Campinas  ' });
    expect(result.success && result.data.destination).toBe('Planta Campinas');
  });

  it.each(['', '   '])('requires a destination (%j)', (destination) => {
    const result = destinationSchema.safeParse({ destination });
    expect(result.error?.issues[0]?.message).toBe('required');
  });

  it('rejects a destination that is too long', () => {
    const tooLong = 'x'.repeat(DESTINATION_MAX_LENGTH + 1);
    expect(destinationSchema.safeParse({ destination: tooLong }).error?.issues[0]?.message).toBe(
      'tooLong',
    );
    expect(
      destinationSchema.safeParse({ destination: 'x'.repeat(DESTINATION_MAX_LENGTH) }).success,
    ).toBe(true);
  });
});
