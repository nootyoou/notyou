// src/components/admin/MonthField.tsx
import { PRESENT, fromMonthValue, isPresent, toMonthValue } from '@/lib/monthDate'

interface MonthFieldProps {
  label: string
  name: string
  /** stored text, e.g. "Nov 2024" or "Present" */
  value: string
  onChange: (text: string) => void
  required?: boolean
  allowPresent?: boolean
  error?: string
}

/** Month picker (native calendar) that reads/writes the DB's "Mon YYYY" text format. */
export function MonthField({ label, name, value, onChange, required, allowPresent, error }: MonthFieldProps) {
  const present = allowPresent && isPresent(value)
  const monthValue = toMonthValue(value)
  const unreadable = Boolean(value.trim()) && !present && !monthValue

  return (
    <div className="form-group">
      <label htmlFor={name}>
        {label}
        {required ? <span className="field-required">*</span> : <span className="field-optional">optional</span>}
      </label>
      <input
        id={name}
        name={name}
        type="month"
        value={present ? '' : monthValue}
        disabled={present}
        onChange={(e) => onChange(fromMonthValue(e.target.value))}
      />
      {allowPresent && (
        <label className="month-field__present">
          <input type="checkbox" checked={Boolean(present)} onChange={(e) => onChange(e.target.checked ? PRESENT : '')} />
          Present (still here)
        </label>
      )}
      {unreadable && <div className="field-hint">Saved as “{value}”. Pick a month to replace it.</div>}
      {error && <div className="field-error">{error}</div>}
    </div>
  )
}
