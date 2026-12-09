import Field from '../common/Field'
import { FIELD_CLASSES } from '../common/fieldClasses'
import TextInput from '../common/TextInput'
import { getFieldOptions, type KitField, type KitValues } from './kitDefinition'

type KitFieldInputProps = {
  field: KitField
  value: string
  values: KitValues
  onChange: (value: string) => void
}

function KitFieldInput({ field, value, values, onChange }: KitFieldInputProps) {
  const inputId = `kit-${field.id}`
  const label = field.required ? `${field.label} *` : field.label

  if (field.type === 'select') {
    return (
      <Field id={inputId} label={label} layout="inline">
        <select
          id={inputId}
          required={field.required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD_CLASSES}
        >
          {field.emptyLabel !== undefined && <option value="">{field.emptyLabel}</option>}
          {getFieldOptions(field, values).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
    )
  }

  const isNumber = field.type === 'number'

  return (
    <Field id={inputId} label={label} layout="inline">
      <TextInput
        id={inputId}
        value={value}
        onChange={(nextValue) => onChange(isNumber ? nextValue.replace(/[^\d,.]/g, '') : nextValue)}
        placeholder={field.placeholder ?? (isNumber ? '0' : '')}
        required={field.required}
        inputMode={isNumber ? 'decimal' : 'text'}
      />
    </Field>
  )
}

export default KitFieldInput
