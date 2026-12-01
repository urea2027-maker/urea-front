import { useTranslation } from 'react-i18next';
import { SPEED_LIMIT_KMH } from '../trip';
import styles from './Speedometer.module.css';

const MAX_KMH = 120;
const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC = CIRCUMFERENCE * 0.75; // a 270 degree dial, open at the bottom
const START_ANGLE = 135; // degrees, measured clockwise from 3 o'clock

interface SpeedometerProps {
  speedKmh: number;
  /** A trip is in progress; otherwise the dial rests at zero. */
  active: boolean;
  gpsUnavailable: boolean;
  violations: number;
}

/** Dial with the current speed, the limit always in sight and a red alert above it. */
export function Speedometer({ speedKmh, active, gpsUnavailable, violations }: SpeedometerProps) {
  const { t } = useTranslation('driver');
  const speed = Math.round(speedKmh);
  const over = speedKmh > SPEED_LIMIT_KMH;
  const fraction = Math.min(speedKmh / MAX_KMH, 1);
  const limitAngle = START_ANGLE + (SPEED_LIMIT_KMH / MAX_KMH) * 270;

  return (
    <section className={styles.section} aria-labelledby="speed-title" data-over={over || undefined}>
      <h2 id="speed-title" className={styles.title}>
        {t('speed.title')}
      </h2>

      <div className={styles.body}>
        <div
          className={styles.dial}
          role="meter"
          aria-label={t('speed.label')}
          aria-valuemin={0}
          aria-valuemax={MAX_KMH}
          aria-valuenow={Math.min(speed, MAX_KMH)}
          aria-valuetext={t('speed.valueText', { value: speed })}
        >
          <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
            <circle
              className={styles.track}
              cx="60"
              cy="60"
              r={RADIUS}
              strokeDasharray={`${ARC} ${CIRCUMFERENCE}`}
              transform={`rotate(${START_ANGLE} 60 60)`}
            />
            <circle
              className={styles.value}
              cx="60"
              cy="60"
              r={RADIUS}
              strokeDasharray={`${ARC * fraction} ${CIRCUMFERENCE}`}
              transform={`rotate(${START_ANGLE} 60 60)`}
            />
            {/* Tick on the dial at the speed limit. */}
            <line
              className={styles.limitTick}
              x1={60 + (RADIUS - 8) * Math.cos((limitAngle * Math.PI) / 180)}
              y1={60 + (RADIUS - 8) * Math.sin((limitAngle * Math.PI) / 180)}
              x2={60 + (RADIUS + 8) * Math.cos((limitAngle * Math.PI) / 180)}
              y2={60 + (RADIUS + 8) * Math.sin((limitAngle * Math.PI) / 180)}
            />
          </svg>
          <p className={styles.reading}>
            <span className={styles.number}>{speed}</span>
            <span className={styles.unit}>{t('speed.unit')}</span>
          </p>
        </div>

        <div className={styles.info}>
          <p className={styles.limit}>{t('speed.limit', { limit: SPEED_LIMIT_KMH })}</p>

          {over ? (
            <p className={styles.alert} role="alert">
              {t('speed.over')}
            </p>
          ) : (
            <p className={styles.state}>{active ? t('speed.withinLimit') : t('speed.idle')}</p>
          )}

          {gpsUnavailable && <p className={styles.gps}>{t('speed.gpsUnavailable')}</p>}
          {active && violations > 0 && (
            <p className={styles.violations}>{t('speed.violations', { count: violations })}</p>
          )}
        </div>
      </div>
    </section>
  );
}
