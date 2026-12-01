import { useTranslation } from 'react-i18next';
import type { Driver } from '@/features/fleet';
import { Dialog } from '@/shared/components';
import { NewServiceOrderForm } from './NewServiceOrderForm';

interface NewServiceOrderDialogProps {
  open: boolean;
  drivers: Driver[];
  onClose: () => void;
}

export function NewServiceOrderDialog({ open, drivers, onClose }: NewServiceOrderDialogProps) {
  const { t } = useTranslation('admin');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('serviceOrder.title')}
      description={t('serviceOrder.description')}
    >
      <NewServiceOrderForm drivers={drivers} onClose={onClose} />
    </Dialog>
  );
}
