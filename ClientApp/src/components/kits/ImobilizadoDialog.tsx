import { useState, type FormEvent } from 'react'
import Button from '../common/Button'
import Field from '../common/Field'
import TextInput from '../common/TextInput'

type ImobilizadoDialogProps = {
  onConfirm: (imobilizado: string) => void
  onCancel: () => void
}

// Pede o número do imobilizado (só dígitos, sem tamanho fixo) antes de consolidar o projeto pela
// primeira vez; ele vira o ID único do projeto, usado para nomear o arquivo exportado.
function ImobilizadoDialog({ onConfirm, onCancel }: ImobilizadoDialogProps) {
  const [value, setValue] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (value.length === 0) return
    onConfirm(value)
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4"
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="imobilizado-dialog-title"
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-xl"
      >
        <h2 id="imobilizado-dialog-title" className="text-lg font-bold text-ink">
          Número do imobilizado
        </h2>
        <p className="text-sm text-ink">
          Informe o número do imobilizado deste projeto. Ele identifica o projeto no Histórico de Cálculos e nomeia o
          arquivo exportado.
        </p>
        <Field id="imobilizado" label="Número do imobilizado *">
          <TextInput
            id="imobilizado"
            value={value}
            onChange={(next) => setValue(next.replace(/\D/g, ''))}
            placeholder="Ex.: 000123"
            required
            inputMode="decimal"
          />
        </Field>
        <div className="flex justify-end gap-3">
          <Button variant="outline" icon="close" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" icon="check">
            Confirmar
          </Button>
        </div>
      </form>
    </div>
  )
}

export default ImobilizadoDialog
