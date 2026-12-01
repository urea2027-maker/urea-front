import { useTranslation } from 'react-i18next';
import { Dialog } from '@/shared/components';
import type { DriverOrderFormValues } from '../schemas/driverOrderSchema';
import { DriverServiceOrderForm } from './DriverServiceOrderForm';

interface DriverServiceOrderDialogProps {
  open: boolean;
  defaults?: Partial<DriverOrderFormValues>;
  onClose: () => void;
}

export function DriverServiceOrderDialog({
  open,
  defaults,
  onClose,
}: DriverServiceOrderDialogProps) {
  const { t } = useTranslation('driver');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('serviceOrder.title')}
      description={t('serviceOrder.description')}
    >
      <DriverServiceOrderForm defaults={defaults} onClose={onClose} />
    </Dialog>
  );
}
