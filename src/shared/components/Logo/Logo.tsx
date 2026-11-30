import logo from '@/assets/brand/urea-logo.jpeg';
import styles from './Logo.module.css';

export function Logo({ size = 96, alt = 'Urea' }: { size?: number; alt?: string }) {
  return (
    <img
      src={logo}
      alt={alt}
      width={size}
      height={size}
      className={styles.logo}
      style={{ width: size, height: size }}
    />
  );
}
