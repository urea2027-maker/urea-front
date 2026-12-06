import { whatsappPhoneForDriver } from './whatsappContact';

describe('whatsappPhoneForDriver', () => {
  const driver = { id: 'driver-cognito-id', phone: '5511900000001' };

  it('uses the configured number only for the matching driver', () => {
    expect(whatsappPhoneForDriver(driver, 'driver-cognito-id', '573134300215')).toBe('573134300215');
    expect(whatsappPhoneForDriver(driver, 'another-driver', '573134300215')).toBe('5511900000001');
  });

  it('keeps the fleet phone when no override is configured', () => {
    expect(whatsappPhoneForDriver(driver, 'driver-cognito-id', '')).toBe('5511900000001');
  });
});
