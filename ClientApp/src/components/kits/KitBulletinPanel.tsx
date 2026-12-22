import Button from '../common/Button'
import { formatPrice } from '../../services/cotacoesService'
import type { KitConsolidation } from './kitDefinition'

type KitBulletinPanelProps = {
  consolidation: KitConsolidation
  imobilizado: string
  onDownload: () => void
  exporting?: boolean
}

function KitBulletinPanel({ consolidation, imobilizado, onDownload, exporting = false }: KitBulletinPanelProps) {
  return (
    <section
      aria-label="Projeto consolidado"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-700 p-4 text-white shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold uppercase text-white/80">
          Imobilizado <strong className="ml-1 text-base font-extrabold text-white">{imobilizado}</strong>
        </p>
        <p className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold uppercase text-white/80">
          Total com BDI{' '}
          <strong className="ml-1 text-xl font-extrabold text-white">{formatPrice(consolidation.totalWithBdi)}</strong>
        </p>
      </div>
      <Button variant="outline" icon="download" onClick={onDownload} disabled={exporting}>
        {exporting ? 'Exportando…' : 'Exportar Projeto'}
      </Button>
    </section>
  )
}

export default KitBulletinPanel
