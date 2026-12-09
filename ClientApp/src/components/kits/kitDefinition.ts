// Contrato de um kit DRC: cada kit é descrito por dados (campos de entrada) e por uma função
// de cálculo (saída). A tela genérica (`KitCalculator`) renderiza qualquer definição, então
// criar ou editar um kit não exige mexer em componentes nem em rotas.

export type KitFieldOption = { value: string; label: string }

type KitFieldBase = {
  id: string
  label: string
  required?: boolean
  defaultValue?: string
}

export type KitTextField = KitFieldBase & {
  type: 'text'
  placeholder?: string
}

export type KitNumberField = KitFieldBase & {
  type: 'number'
  placeholder?: string
}

export type KitSelectField = KitFieldBase & {
  type: 'select'
  // Pode depender de outros campos (ex.: diâmetros disponíveis para o material escolhido).
  options: KitFieldOption[] | ((values: KitValues) => KitFieldOption[])
  emptyLabel?: string
}

export type KitField = KitTextField | KitNumberField | KitSelectField

export type KitSection = {
  id: string
  // Seções sem título (ex.: dados de identificação) aparecem sem cabeçalho.
  title?: string
  fields: KitField[]
}

export type KitValues = Record<string, string>

// Linha do boletim de medição: serviço da Base de Preços com quantidade e preço unitário.
export type KitMeasurementItem = {
  code: string
  description: string
  unit: string
  quantity: number
  unitPrice: number
}

export type KitDefinition = {
  sections: KitSection[]
  // Campos que identificam o trecho na lista e informam sua extensão em metros.
  identificationFieldId: string
  extensionFieldId: string
  // TEMPORÁRIO: simula o cálculo até a API existir. Devolve os serviços medidos para um trecho.
  calculateItems: (values: KitValues) => KitMeasurementItem[]
}

// Um trecho é uma passagem pelo formulário do kit; o projeto é a soma de todos os trechos.
export type KitTrecho = { id: string; values: KitValues }

export type KitTrechoSummary = {
  title: string
  extension: number
  totalWithoutBdi: number
  bdiPercent: number
  totalWithBdi: number
  totalWithBdiPerMeter: number
}

export type KitConsolidation = { items: KitMeasurementItem[]; total: number; totalWithBdi: number }

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function getItemValue(item: KitMeasurementItem): number {
  return round2(item.quantity * item.unitPrice)
}

function sumItems(items: KitMeasurementItem[]): number {
  return round2(items.reduce((sum, item) => sum + getItemValue(item), 0))
}

// TEMPORÁRIO: BDI fixo até o percentual vir da API/planilha.
export const BDI_PERCENT = 28

export function withBdi(value: number): number {
  return round2(value * (1 + BDI_PERCENT / 100))
}

// Sugere o próximo FID numérico: maior número inteiro já usado + 1, para nunca repetir um existente
// (mesmo após excluir trechos). Identificações que não são só números são ignoradas.
export function getNextIdentification(definition: KitDefinition, trechos: KitTrecho[]): string {
  const used = trechos
    .map((trecho) => trecho.values[definition.identificationFieldId]?.trim() ?? '')
    .filter((value) => /^\d+$/.test(value))
    .map(Number)

  return String(Math.max(0, ...used) + 1)
}

export function getTrechoSummary(definition: KitDefinition, trecho: KitTrecho, position: number): KitTrechoSummary {
  const extension = parseNumber(trecho.values[definition.extensionFieldId]) ?? 0
  const totalWithoutBdi = sumItems(definition.calculateItems(trecho.values))
  const totalWithBdi = withBdi(totalWithoutBdi)

  return {
    title: trecho.values[definition.identificationFieldId]?.trim() || `Trecho ${position}`,
    extension,
    totalWithoutBdi,
    bdiPercent: BDI_PERCENT,
    totalWithBdi,
    totalWithBdiPerMeter: extension > 0 ? round2(totalWithBdi / extension) : 0,
  }
}

// Une os serviços iguais (mesmo código e descrição) de todos os trechos, somando as quantidades.
export function consolidateTrechos(definition: KitDefinition, trechos: KitTrecho[]): KitConsolidation {
  const merged = new Map<string, KitMeasurementItem>()

  trechos.forEach((trecho) => {
    definition.calculateItems(trecho.values).forEach((item) => {
      const key = `${item.code}|${item.description}`
      const existing = merged.get(key)
      merged.set(key, existing ? { ...existing, quantity: round2(existing.quantity + item.quantity) } : item)
    })
  })

  const items = [...merged.values()].sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true }))
  // Soma o total com BDI de cada trecho, igual ao "Total acumulado" da lista de trechos.
  const totalWithBdi = round2(
    trechos.reduce((sum, trecho) => sum + withBdi(sumItems(definition.calculateItems(trecho.values))), 0),
  )

  return { items, total: sumItems(items), totalWithBdi }
}

export const YES_NO_OPTIONS: KitFieldOption[] = [
  { value: 'sim', label: 'Sim' },
  { value: 'nao', label: 'Não' },
]

export function getDefaultValues(definition: KitDefinition): KitValues {
  return Object.fromEntries(
    definition.sections.flatMap((section) => section.fields.map((field) => [field.id, field.defaultValue ?? ''])),
  )
}

export function getFieldOptions(field: KitSelectField, values: KitValues): KitFieldOption[] {
  return typeof field.options === 'function' ? field.options(values) : field.options
}

// Quando um campo muda, as opções dos campos que dependem dele também mudam. Valores que deixaram
// de ser válidos passam para a primeira opção disponível. Os campos são avaliados na ordem da
// definição, então um campo dependente deve vir depois do campo de que depende.
export function normalizeValues(definition: KitDefinition, values: KitValues): KitValues {
  const normalized = { ...values }

  definition.sections.forEach((section) =>
    section.fields.forEach((field) => {
      if (field.type !== 'select' || typeof field.options !== 'function') return
      const options = field.options(normalized)
      if (!options.some((option) => option.value === normalized[field.id])) {
        normalized[field.id] = options[0]?.value ?? ''
      }
    }),
  )

  return normalized
}

// Os campos numéricos usam vírgula decimal ("1,50"); o cálculo precisa de número.
export function parseNumber(value: string | undefined): number | null {
  const normalized = (value ?? '').trim().replace(',', '.')
  if (normalized === '') return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

export function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
