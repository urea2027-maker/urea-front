import { useTranslation } from 'react-i18next';
import { Dialog } from '@/shared/components';
import type { Driver } from '../types';
import { NewServiceOrderForm } from './NewServiceOrderForm';

interface NewServiceOrderDialogProps {
  open: boolean;
  drivers: Driver[];
  onClose: () => void;
}

/** Form to register an incident by hand; shared by the admin and maintenance modules. */
export function NewServiceOrderDialog({ open, drivers, onClose }: NewServiceOrderDialogProps) {
  const { t } = useTranslation('fleet');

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
