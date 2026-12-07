import { useEffect, useMemo, useRef, useState } from 'react'
import ConfirmDialog from '../common/ConfirmDialog'
import { useToast } from '../common/useToast'
import KitBulletinPanel from './KitBulletinPanel'
import KitTrechoForm from './KitTrechoForm'
import KitTrechosSection from './KitTrechosSection'
import {
  consolidateTrechos,
  getDefaultValues,
  getNextIdentification,
  getTrechoSummary,
  type KitConsolidation,
  type KitDefinition,
  type KitTrecho,
  type KitValues,
} from './kitDefinition'

const DELETE_WARNING = {
  before: 'Atenção: você está ',
  highlight: 'excluindo um trecho do projeto',
  after: '. Esta ação não poderá ser desfeita.',
}

// `editingId` é o trecho em edição; `null` indica um trecho novo.
type FormState = { editingId: string | null } | null

type KitCalculatorProps = {
  definition: KitDefinition
}

function KitCalculator({ definition }: KitCalculatorProps) {
  const [trechos, setTrechos] = useState<KitTrecho[]>([])
  const [form, setForm] = useState<FormState>(null)
  const [trechoToDelete, setTrechoToDelete] = useState<string | null>(null)
  const [consolidation, setConsolidation] = useState<KitConsolidation | null>(null)
  const bulletinRef = useRef<HTMLDivElement>(null)
  const { showToast, toastElement } = useToast()

  const rows = useMemo(
    () => trechos.map((trecho, index) => ({ id: trecho.id, ...getTrechoSummary(definition, trecho, index + 1) })),
    [definition, trechos],
  )

  useEffect(() => {
    if (consolidation) bulletinRef.current?.scrollIntoView({ block: 'start' })
  }, [consolidation])

  const editingTrecho = form?.editingId ? trechos.find((trecho) => trecho.id === form.editingId) : undefined

  // Qualquer mudança nos trechos invalida o boletim já consolidado.
  function changeTrechos(next: (current: KitTrecho[]) => KitTrecho[]) {
    setTrechos(next)
    setConsolidation(null)
  }

  function handleSubmit(values: KitValues) {
    const title = values[definition.identificationFieldId]?.trim()

    if (editingTrecho) {
      changeTrechos((current) =>
        current.map((trecho) => (trecho.id === editingTrecho.id ? { ...trecho, values } : trecho)),
      )
      showToast(`Trecho ${title} atualizado!`, 'success')
    } else {
      changeTrechos((current) => [...current, { id: crypto.randomUUID(), values }])
      showToast(`Trecho ${title} adicionado ao projeto!`, 'success')
    }

    setForm(null)
  }

  function handleConfirmDelete() {
    changeTrechos((current) => current.filter((trecho) => trecho.id !== trechoToDelete))
    setTrechoToDelete(null)
  }

  function handleConsolidate() {
    setConsolidation(consolidateTrechos(definition, trechos))
    showToast('Projeto consolidado com sucesso!', 'success')
  }

  if (form) {
    // O FID de um trecho novo já vem preenchido com o próximo número livre (1, 2, 3…).
    const initialValues =
      editingTrecho?.values ?? {
        ...getDefaultValues(definition),
        [definition.identificationFieldId]: getNextIdentification(definition, trechos),
      }

    return (
      <KitTrechoForm
        key={form.editingId ?? 'novo'}
        definition={definition}
        title={editingTrecho ? 'Editar trecho' : 'Novo trecho'}
        submitLabel={editingTrecho ? 'Salvar alterações' : 'Adicionar trecho'}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        onCancel={() => setForm(null)}
      />
    )
  }

  return (
    <>
      {toastElement}

      <KitTrechosSection
        trechos={rows}
        onAdd={() => setForm({ editingId: null })}
        onEdit={(id) => setForm({ editingId: id })}
        onDelete={setTrechoToDelete}
        onConsolidate={handleConsolidate}
      />

      {consolidation && (
        <div ref={bulletinRef} className="scroll-mt-4">
          <KitBulletinPanel
            consolidation={consolidation}
            onDownload={() => showToast('O XLS não foi gerado: a integração com a API ainda não está disponível.')}
          />
        </div>
      )}

      {trechoToDelete && (
        <ConfirmDialog
          title="Excluir trecho"
          warning={DELETE_WARNING}
          question={`Deseja realmente excluir o trecho "${rows.find((row) => row.id === trechoToDelete)?.title ?? ''}"?`}
          confirmLabel="Excluir"
          onConfirm={handleConfirmDelete}
          onCancel={() => setTrechoToDelete(null)}
        />
      )}
    </>
  )
}

export default KitCalculator
