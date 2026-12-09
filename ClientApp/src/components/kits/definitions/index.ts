import type { KitDefinition } from '../kitDefinition'
import adutoraRedeAgua from './adutoraRedeAgua'

// Para publicar um novo kit: criar a definição neste diretório, registrá-la aqui com o mesmo
// `id` do kit em `services/kitsService.ts` e mudar o status dele para 'available'.
const KIT_DEFINITIONS: Record<string, KitDefinition> = {
  'adutora-e-rede-de-agua': adutoraRedeAgua,
}

export function getKitDefinition(kitId: string): KitDefinition | null {
  return KIT_DEFINITIONS[kitId] ?? null
}
