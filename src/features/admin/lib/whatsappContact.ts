import type { Driver } from '@/features/fleet';

export function whatsappPhoneForDriver(
  driver: Pick<Driver, 'id' | 'phone'>,
  overrideDriverId: string,
  overridePhone: string,
): string {
  return overrideDriverId !== '' && driver.id === overrideDriverId && overridePhone !== ''
    ? overridePhone
    : driver.phone;
}
