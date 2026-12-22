import { useEffect, useMemo, useRef, useState } from 'react'
import ConfirmDialog from '../common/ConfirmDialog'
import { useToast } from '../common/useToast'
import { deleteTrecho, downloadTrechos, saveTrecho, triggerDownload } from '../../services/kitTrechosService'
import ImobilizadoDialog from './ImobilizadoDialog'
import KitBulletinPanel from './KitBulletinPanel'
import KitTrechoForm from './KitTrechoForm'
import KitTrechosSection from './KitTrechosSection'
import {
  consolidateTrechos,
  getDefaultValues,
  getNextIdentification,
  getSpreadsheetValues,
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

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

// `editingId` é o trecho em edição; `null` indica um trecho novo.
type FormState = { editingId: string | null } | null

type KitCalculatorProps = {
  kitId: string
  definition: KitDefinition
}

function KitCalculator({ kitId, definition }: KitCalculatorProps) {
  const [trechos, setTrechos] = useState<KitTrecho[]>([])
  const [form, setForm] = useState<FormState>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [trechoToDelete, setTrechoToDelete] = useState<string | null>(null)
  const [consolidation, setConsolidation] = useState<KitConsolidation | null>(null)
  const [isConsolidating, setIsConsolidating] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  // ID único do projeto (número do imobilizado), pedido na primeira consolidação e reaproveitado
  // nas exportações seguintes; nomeia o arquivo .zip exportado.
  const [imobilizado, setImobilizado] = useState<string | null>(null)
  const [showImobilizadoDialog, setShowImobilizadoDialog] = useState(false)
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

  // Envia o trecho para a API, que preenche a planilha-modelo, deixa o Excel recalcular e salva uma
  // cópia só dela; os 4 totais exibidos vêm direto dessa planilha.
  async function handleSubmit(values: KitValues) {
    const title = values[definition.identificationFieldId]?.trim()
    const trechoId = editingTrecho?.id ?? crypto.randomUUID()

    setIsSaving(true)
    try {
      const result = await saveTrecho(kitId, trechoId, getSpreadsheetValues(definition, values))

      if (editingTrecho) {
        changeTrechos((current) =>
          current.map((trecho) => (trecho.id === editingTrecho.id ? { ...trecho, values, result } : trecho)),
        )
        showToast(`Trecho ${title} atualizado!`, 'success')
      } else {
        changeTrechos((current) => [...current, { id: trechoId, values, result }])
        showToast(`Trecho ${title} adicionado ao projeto!`, 'success')
      }

      setForm(null)
    } catch (error) {
      showToast(errorMessage(error, 'Não foi possível calcular o trecho na planilha.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleConfirmDelete() {
    const trechoId = trechoToDelete
    if (!trechoId) return

    setTrechoToDelete(null)
    try {
      await deleteTrecho(kitId, trechoId)
      changeTrechos((current) => current.filter((trecho) => trecho.id !== trechoId))
    } catch (error) {
      showToast(errorMessage(error, 'Não foi possível excluir a planilha do trecho.'))
    }
  }

  // Baixa um ZIP com a planilha preenchida de cada trecho (cada uma já salva no servidor ao ser
  // adicionada/editada). O nome do arquivo é o número do imobilizado: o ID único do projeto.
  async function exportZip(imobilizadoNumber: string) {
    const references = rows.map((row) => ({ id: row.id, name: row.title }))
    const zip = await downloadTrechos(kitId, references)
    triggerDownload(zip, `${imobilizadoNumber}.zip`)
  }

  async function runConsolidate(imobilizadoNumber: string) {
    setIsConsolidating(true)
    try {
      await exportZip(imobilizadoNumber)
      setConsolidation(consolidateTrechos(trechos))
      showToast('Projeto consolidado! As planilhas de todos os trechos foram salvas em um arquivo .zip.', 'success')
    } catch (error) {
      showToast(errorMessage(error, 'Não foi possível consolidar o projeto.'))
    } finally {
      setIsConsolidating(false)
    }
  }

  // Na primeira consolidação, pede o número do imobilizado; nas seguintes, reaproveita o já informado.
  function handleConsolidate() {
    if (imobilizado) {
      void runConsolidate(imobilizado)
    } else {
      setShowImobilizadoDialog(true)
    }
  }

  function handleConfirmImobilizado(value: string) {
    setImobilizado(value)
    setShowImobilizadoDialog(false)
    void runConsolidate(value)
  }

  async function handleExport() {
    if (!imobilizado) return

    setIsExporting(true)
    try {
      await exportZip(imobilizado)
    } catch (error) {
      showToast(errorMessage(error, 'Não foi possível exportar o projeto.'))
    } finally {
      setIsExporting(false)
    }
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
        submittingLabel="Calculando…"
        submitting={isSaving}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        onCancel={() => setForm(null)}
      />
    )
  }

  return (
    <>
      {toastElement}

      {consolidation && imobilizado && (
        <div ref={bulletinRef} className="scroll-mt-4">
          <KitBulletinPanel
            consolidation={consolidation}
            imobilizado={imobilizado}
            onDownload={handleExport}
            exporting={isExporting}
          />
        </div>
      )}

      <KitTrechosSection
        trechos={rows}
        onAdd={() => setForm({ editingId: null })}
        onEdit={(id) => setForm({ editingId: id })}
        onDelete={setTrechoToDelete}
        onConsolidate={handleConsolidate}
        consolidating={isConsolidating}
      />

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

      {showImobilizadoDialog && (
        <ImobilizadoDialog onConfirm={handleConfirmImobilizado} onCancel={() => setShowImobilizadoDialog(false)} />
      )}
    </>
  )
}

export default KitCalculator
