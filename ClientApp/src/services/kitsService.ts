import { createSamplePdfUrl } from './samplePdf'

export type KitFilterId = 'agua' | 'esgoto' | 'vca' | 'mnd'

export type KitFilterOption = {
  id: KitFilterId
  label: string
}

export type KitFilterGroup = {
  id: 'rede' | 'metodo'
  label: string
  options: KitFilterOption[]
}

// Um filtro ativo por grupo (no máximo uma rede e um método); os grupos se somam.
export type KitFilterSelection = Partial<Record<KitFilterGroup['id'], KitFilterId>>

export function filterKits(kits: DrcKit[], selection: KitFilterSelection): DrcKit[] {
  const selectedTags = Object.values(selection).filter((tag): tag is KitFilterId => Boolean(tag))
  return kits.filter((kit) => selectedTags.every((tag) => kit.tags.includes(tag)))
}

export type DrcKit = {
  id: string
  title: string
  icon: 'waves' | 'road'
  tags: KitFilterId[]
  status: 'available' | 'soon'
}

export const KITS_DRC_PATH = '/sistema/kits-drc'

export function getKitPath(kitId: string): string {
  return `${KITS_DRC_PATH}/${kitId}`
}

export type KitCalculation = {
  id: string
  createdAt: string
  // Número do imobilizado: ID único do projeto consolidado, informado pelo usuário na calculadora.
  imobilizado: string
  summary: string
  totalWithBdi: number
  responsavel: string
  pdfFileName: string
  pdfUrl: string
}

// TEMPORÁRIO: histórico fictício até existir API/banco. O PDF é simulado em memória.
export function getKitCalculations(kitId: string): KitCalculation[] {
  if (kitId !== 'adutora-e-rede-de-agua') return []

  const responsavel = 'Rafael Pequino Freire'
  const entries = [
    { id: '3', createdAt: '2026-11-12T14:32:00', imobilizado: '123456', summary: '100 m · Ferro fundido · DN 0,200', totalWithBdi: 184250.9 },
    { id: '2', createdAt: '2026-11-05T09:10:00', imobilizado: '123105', summary: '250 m · PVC · DN 0,150', totalWithBdi: 312980.45 },
    { id: '1', createdAt: '2026-10-28T16:48:00', imobilizado: '122888', summary: '80 m · PEAD · DN 0,300', totalWithBdi: 129400 },
  ]

  return entries.map((entry) => {
    const pdfFileName = `calculo-${kitId}-${entry.id}.pdf`
    return { ...entry, responsavel, pdfFileName, pdfUrl: createSamplePdfUrl(`Calculo ${entry.imobilizado}`) }
  })
}

export const KIT_FILTER_GROUPS: KitFilterGroup[] = [
  {
    id: 'rede',
    label: 'Tipo de rede',
    options: [
      { id: 'agua', label: 'Água' },
      { id: 'esgoto', label: 'Esgoto' },
    ],
  },
  {
    id: 'metodo',
    label: 'Método construtivo',
    options: [
      { id: 'vca', label: 'VCA' },
      { id: 'mnd', label: 'MND' },
    ],
  },
]

// TEMPORÁRIO: dados fictícios até existir API/banco.
export function getDrcKits(): DrcKit[] {
  return [
    {
      id: 'adutora-e-rede-de-agua',
      title: 'Adutora e Rede de Água',
      icon: 'waves',
      tags: ['agua', 'vca'],
      status: 'available',
    },
  ]
}

export function getDrcKit(id: string): DrcKit | null {
  return getDrcKits().find((kit) => kit.id === id) ?? null
}
