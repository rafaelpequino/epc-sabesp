import Button from '../common/Button'
import { formatPrice } from '../../services/cotacoesService'
import { formatNumber, getItemValue, type KitConsolidation } from './kitDefinition'

const HEADERS = ['Cód. SABESP', 'Descrição do serviço consolidado', 'Unid.', 'Qtd total', 'Preço unit.', 'Valor parcial']

type KitBulletinPanelProps = {
  consolidation: KitConsolidation
  onDownload: () => void
}

function KitBulletinPanel({ consolidation, onDownload }: KitBulletinPanelProps) {
  return (
    <section aria-labelledby="kit-bulletin-title" className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-brand-700 p-4 text-white sm:p-5">
        <div>
          <h2 id="kit-bulletin-title" className="text-lg font-bold">
            Boletim de medição consolidado
          </h2>
          <p className="mt-1 text-sm text-white/80">Soma quantitativa de todos os trechos do projeto cruzada com a Base de Preços.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold uppercase text-white/80">
            Custo direto total{' '}
            <strong className="ml-1 text-xl font-extrabold text-white">{formatPrice(consolidation.total)}</strong>
          </p>
          <Button variant="outline" icon="download" onClick={onDownload}>
            Baixar XLS
          </Button>
        </div>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-brand-50 text-xs font-bold text-brand-700">
              {HEADERS.map((header, index) => (
                <th key={header} scope="col" className={`px-4 py-3.5 ${index >= 2 ? (index === 2 ? 'text-center' : 'text-right') : ''}`}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-xs text-ink">
            {consolidation.items.map((item) => (
              <tr key={`${item.code}|${item.description}`} className="transition-colors hover:bg-brand-50/60">
                <td className="whitespace-nowrap px-4 py-3.5 font-bold text-brand-700">{item.code}</td>
                <td className="px-4 py-3.5">{item.description}</td>
                <td className="px-4 py-3.5 text-center text-ink-muted">{item.unit}</td>
                <td className="px-4 py-3.5 text-right font-semibold">{formatNumber(item.quantity)}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right text-ink-muted">{formatPrice(item.unitPrice)}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold">{formatPrice(getItemValue(item))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default KitBulletinPanel
