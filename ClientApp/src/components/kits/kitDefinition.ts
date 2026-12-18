// Contrato de um kit DRC: cada kit é descrito pelas seções e campos do formulário. A tela genérica
// (`KitCalculator`) renderiza qualquer definição, então criar ou editar um kit não exige mexer em
// componentes nem em rotas. O cálculo em si é feito pela planilha do kit no Excel, no servidor
// (ver `services/kitTrechosService.ts`); o frontend só envia os valores por célula e exibe os
// totais que a API devolve.

import type { TrechoResult } from '../../services/kitTrechosService'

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

export type KitDefinition = {
  sections: KitSection[]
  // Campo que identifica o trecho na lista (ex.: FID).
  identificationFieldId: string
}

// Um trecho é uma passagem pelo formulário do kit, já calculada pela planilha; o projeto é a soma
// de todos os trechos.
export type KitTrecho = { id: string; values: KitValues; result: TrechoResult }

export type KitTrechoSummary = TrechoResult & { title: string }

export type KitConsolidation = { totalWithoutBdi: number; totalWithBdi: number }

function round2(value: number): number {
  return Math.round(value * 100) / 100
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
  return {
    title: trecho.values[definition.identificationFieldId]?.trim() || `Trecho ${position}`,
    ...trecho.result,
  }
}

// Soma os totais já calculados de cada trecho, igual ao "Total acumulado" da lista de trechos.
export function consolidateTrechos(trechos: KitTrecho[]): KitConsolidation {
  return {
    totalWithoutBdi: round2(trechos.reduce((sum, trecho) => sum + trecho.result.totalWithoutBdi, 0)),
    totalWithBdi: round2(trechos.reduce((sum, trecho) => sum + trecho.result.totalWithBdi, 0)),
  }
}

// Os campos do formulário são enviados à API como células da planilha (ex.: "F14"), exceto a
// identificação do trecho (ex.: FID), que só existe no sistema e não tem célula correspondente.
export function getSpreadsheetValues(definition: KitDefinition, values: KitValues): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter(([fieldId]) => fieldId !== definition.identificationFieldId))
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
