import { COMPANIES, type CompanyId } from '@/shared/company/companies';
import styles from './CompanyLogo.module.css';

/** Company logo on a white badge: the artwork is made for white backgrounds, also in dark mode. */
export function CompanyLogo({ companyId, height = 40 }: { companyId: CompanyId; height?: number }) {
  const company = COMPANIES[companyId];
  return (
    <span className={styles.badge}>
      <img src={company.logo} alt={company.name} className={styles.logo} style={{ height }} />
    </span>
  );
}
