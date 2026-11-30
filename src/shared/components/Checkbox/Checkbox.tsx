import { useId, type InputHTMLAttributes, type Ref } from 'react';
import styles from './Checkbox.module.css';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  ref?: Ref<HTMLInputElement>;
}

export function Checkbox({ label, id, ref, ...rest }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label htmlFor={inputId} className={styles.wrapper}>
      <input id={inputId} ref={ref} type="checkbox" className={styles.input} {...rest} />
      <span>{label}</span>
    </label>
  );
}
