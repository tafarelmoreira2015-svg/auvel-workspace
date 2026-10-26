import { useId } from 'react';

export default function ClientField({ label, error, options, className = '', ...props }) {
  const id = useId();
  return <div className={`client-field ${className}`}>
    <label htmlFor={id}>{label}{props.required && <span className="text-[#547C68]"> *</span>}</label>
    {options ? <select {...props} id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}>{options.map(option => <option key={option.value ?? option} value={option.value ?? option}>{option.label ?? option}</option>)}</select>
      : props.multiline ? <textarea {...Object.fromEntries(Object.entries(props).filter(([key]) => key !== 'multiline'))} id={id} rows={4} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
        : <input {...props} id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />}
    {error && <p id={`${id}-error`} className="text-xs text-[#B95C59]">{error}</p>}
  </div>;
}
