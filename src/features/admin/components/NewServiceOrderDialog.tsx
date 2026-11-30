import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Driver } from '@/features/fleet';
import { NewServiceOrderForm } from './NewServiceOrderForm';
import styles from './NewServiceOrderDialog.module.css';

interface NewServiceOrderDialogProps {
  open: boolean;
  drivers: Driver[];
  onClose: () => void;
}

/** Modal built on the native `<dialog>`: focus trap, Esc and backdrop come from the browser. */
export function NewServiceOrderDialog({ open, drivers, onClose }: NewServiceOrderDialogProps) {
  const { t } = useTranslation('admin');
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="so-title" onClose={onClose}>
      {open && (
        <>
          <h2 id="so-title" className={styles.title}>
            {t('serviceOrder.title')}
          </h2>
          <p className={styles.description}>{t('serviceOrder.description')}</p>
          <NewServiceOrderForm drivers={drivers} onClose={onClose} />
        </>
      )}
    </dialog>
  );
}
