// Integração com a API que preenche a planilha do kit no Excel (ver Controllers/KitTrechosController.cs).
// Cada trecho vira uma cópia da planilha, preenchida e calculada no servidor; o cálculo em si
// nunca acontece no navegador.

export type TrechoResult = {
  totalWithoutBdi: number
  bdiPercent: number
  totalWithBdi: number
  totalWithBdiPerMeter: number
}

export type TrechoFileReference = { id: string; name: string }

type ProblemDetails = { detail?: string; title?: string }

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const problem = (await response.json()) as ProblemDetails
    return problem.detail || problem.title || fallback
  } catch {
    return fallback
  }
}

// Envia os valores do formulário (chave = célula da planilha, ex.: "F14") para a API calcular o
// trecho. Devolve os 4 totais lidos da planilha depois que o Excel recalcula o modelo.
export async function saveTrecho(
  kitId: string,
  trechoId: string,
  values: Record<string, string>,
): Promise<TrechoResult> {
  const response = await fetch(`/api/kits/${kitId}/trechos/${trechoId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ values }),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Não foi possível calcular o trecho na planilha.'))
  }

  return (await response.json()) as TrechoResult
}

export async function deleteTrecho(kitId: string, trechoId: string): Promise<void> {
  const response = await fetch(`/api/kits/${kitId}/trechos/${trechoId}`, { method: 'DELETE' })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Não foi possível excluir a planilha do trecho.'))
  }
}

// Baixa um ZIP com a planilha preenchida de cada trecho informado.
export async function downloadTrechos(kitId: string, trechos: TrechoFileReference[]): Promise<Blob> {
  const response = await fetch(`/api/kits/${kitId}/trechos/download`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trechos }),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Não foi possível consolidar o projeto.'))
  }

  return response.blob()
}

// Dispara o download do arquivo no navegador a partir de um blob já recebido da API.
export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
