import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/useTheme';
import type { ThemeMode } from '@/theme/themeContext';
import { MonitorIcon, MoonIcon, SunIcon } from '../icons';
import styles from './ThemeToggle.module.css';

const OPTIONS = [
  { mode: 'light', Icon: SunIcon },
  { mode: 'dark', Icon: MoonIcon },
  { mode: 'system', Icon: MonitorIcon },
] as const satisfies ReadonlyArray<{ mode: ThemeMode; Icon: typeof SunIcon }>;

export function ThemeToggle() {
  const { t } = useTranslation();
  const { mode, setMode } = useTheme();

  return (
    <div role="group" aria-label={t('theme.label')} className={styles.group}>
      {OPTIONS.map(({ mode: option, Icon }) => (
        <button
          key={option}
          type="button"
          className={styles.option}
          aria-pressed={mode === option}
          aria-label={t(`theme.${option}`)}
          title={t(`theme.${option}`)}
          onClick={() => setMode(option)}
        >
          <Icon />
        </button>
      ))}
    </div>
  );
}
