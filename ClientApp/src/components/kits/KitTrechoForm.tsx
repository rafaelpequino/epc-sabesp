import { useState, type FormEvent } from 'react'
import Button from '../common/Button'
import KitFieldInput from './KitFieldInput'
import { getDefaultValues, type KitDefinition, type KitValues } from './kitDefinition'

const GRID_CLASSES = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4'

type KitTrechoFormProps = {
  definition: KitDefinition
  title: string
  submitLabel: string
  initialValues?: KitValues
  onSubmit: (values: KitValues) => void
  onCancel: () => void
}

function KitTrechoForm({ definition, title, submitLabel, initialValues, onSubmit, onCancel }: KitTrechoFormProps) {
  const [values, setValues] = useState(() => initialValues ?? getDefaultValues(definition))

  function updateValue(fieldId: string, value: string) {
    setValues((current) => ({ ...current, [fieldId]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(values)
  }

  return (
    <form
      className="flex flex-col gap-6 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5"
      onSubmit={handleSubmit}
    >
      <h2 className="text-lg font-bold text-ink">{title}</h2>

      {definition.sections.map((section) => (
        <section key={section.id} className="flex flex-col gap-4">
          {section.title && (
            <h3 className="border-b border-line pb-2 text-sm font-extrabold uppercase text-brand-700">
              {section.title}
            </h3>
          )}
          <div className={GRID_CLASSES}>
            {section.fields.map((field) => (
              <KitFieldInput
                key={field.id}
                field={field}
                value={values[field.id] ?? ''}
                onChange={(value) => updateValue(field.id, value)}
              />
            ))}
          </div>
        </section>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
        <p className="text-sm text-ink-muted">* Campos obrigatórios.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" icon="close" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" icon="check">
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}

export default KitTrechoForm
