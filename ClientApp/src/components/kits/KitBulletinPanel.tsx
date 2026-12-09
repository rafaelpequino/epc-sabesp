import Button from '../common/Button'
import { formatPrice } from '../../services/cotacoesService'
import type { KitConsolidation } from './kitDefinition'

type KitBulletinPanelProps = {
  consolidation: KitConsolidation
  onDownload: () => void
}

function KitBulletinPanel({ consolidation, onDownload }: KitBulletinPanelProps) {
  return (
    <section
      aria-label="Projeto consolidado"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-700 p-4 text-white shadow-sm sm:p-5"
    >
      <p className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold uppercase text-white/80">
        Custo direto total{' '}
        <strong className="ml-1 text-xl font-extrabold text-white">{formatPrice(consolidation.totalWithBdi)}</strong>
      </p>
      <Button variant="outline" icon="download" onClick={onDownload}>
        Baixar PDF
      </Button>
    </section>
  )
}

export default KitBulletinPanel
