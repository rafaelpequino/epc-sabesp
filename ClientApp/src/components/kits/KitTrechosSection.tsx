import Button from '../common/Button'
import Icon from '../common/Icon'
import IconButton from '../common/IconButton'
import { formatPrice } from '../../services/cotacoesService'
import type { KitTrechoSummary } from './kitDefinition'

type KitTrechoRow = KitTrechoSummary & { id: string }

type KitTrechosSectionProps = {
  trechos: KitTrechoRow[]
  onAdd: () => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
  onConsolidate: () => void
  consolidating?: boolean
}

const HEADERS = ['FID', 'Total sem BDI', 'BDI', 'Total com BDI', 'Total com BDI por metro']

function KitTrechosSection({ trechos, onAdd, onEdit, onDelete, onConsolidate, consolidating = false }: KitTrechosSectionProps) {
  const totalWithoutBdi = trechos.reduce((sum, trecho) => sum + trecho.totalWithoutBdi, 0)
  const totalWithBdi = trechos.reduce((sum, trecho) => sum + trecho.totalWithBdi, 0)

  return (
    <section
      aria-labelledby="kit-trechos-title"
      className="flex flex-col gap-4 rounded-2xl border border-line border-l-4 border-l-brand bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="kit-trechos-title" className="flex items-center gap-2.5 text-lg font-bold text-ink">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <Icon name="layers" className="size-4" />
          </span>
          Trechos do projeto
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" icon="plus" onClick={onAdd}>
            Adicionar trecho
          </Button>
          <Button icon="file" onClick={onConsolidate} disabled={trechos.length === 0 || consolidating}>
            {consolidating ? 'Consolidando…' : 'Consolidar projeto'}
          </Button>
        </div>
      </div>

      {trechos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">
          Nenhum trecho adicionado. Use “Adicionar trecho” para começar o projeto.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-brand-50 text-xs font-bold text-brand-700">
                {HEADERS.map((header, index) => (
                  <th key={header} scope="col" className={`px-4 py-3.5 ${index > 0 ? 'text-right' : ''}`}>
                    {header}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3.5">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs text-ink">
              {trechos.map((trecho) => (
                <tr key={trecho.id} className="transition-colors hover:bg-brand-50/60">
                  <td className="px-4 py-3.5 font-semibold text-brand-700">{trecho.title}</td>
                  <td className="px-4 py-3.5 text-right">{formatPrice(trecho.totalWithoutBdi)}</td>
                  <td className="px-4 py-3.5 text-right">{trecho.bdiPercent.toLocaleString('pt-BR')}%</td>
                  <td className="px-4 py-3.5 text-right font-semibold">{formatPrice(trecho.totalWithBdi)}</td>
                  <td className="px-4 py-3.5 text-right font-semibold">{formatPrice(trecho.totalWithBdiPerMeter)}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-1">
                      <IconButton
                        icon="pencil"
                        label={`Editar ${trecho.title}`}
                        title="Editar"
                        onClick={() => onEdit(trecho.id)}
                      />
                      <IconButton
                        icon="trash"
                        label={`Excluir ${trecho.title}`}
                        title="Excluir"
                        onClick={() => onDelete(trecho.id)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-brand-50 text-brand-700">
                <th scope="row" className="px-4 py-3.5 text-left text-sm font-extrabold uppercase">
                  Total acumulado
                </th>
                <td className="px-4 py-3.5 text-right text-base font-extrabold">{formatPrice(totalWithoutBdi)}</td>
                <td />
                <td className="px-4 py-3.5 text-right text-base font-extrabold">{formatPrice(totalWithBdi)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  )
}

export default KitTrechosSection
