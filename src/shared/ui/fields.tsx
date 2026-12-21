import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface TextProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'id'> { label: string; hint?: string; error?: string; value: string; onChange: (v: string) => void }
/** Labelled input; the error is tied to the field, so a screen reader reads both. */
export function TextField({ label, hint, error, value, onChange, ...rest }: TextProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}{hint && <small> ({hint})</small>}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} autoComplete="off" {...rest} />
      {error && <p id={`${id}-e`} className="error" role="alert">{error}</p>}
    </div>
  );
}

interface ChoiceProps<T extends string> { legend: string; name: string; value: T; options: readonly T[]; onChange: (v: T) => void; className: string; children: (v: T) => ReactNode }
/** A radio group that can look like chips, faces or swatches; keyboard and focus come from the platform. */
export function Choice<T extends string>({ legend, name, value, options, onChange, className, children }: ChoiceProps<T>) {
  return (
    <fieldset className="field"><legend>{legend}</legend>
      <div className={className}>{options.map((o) => <label key={o}><input type="radio" name={name} checked={o === value} onChange={() => onChange(o)} />{children(o)}</label>)}</div>
    </fieldset>
  );
}
