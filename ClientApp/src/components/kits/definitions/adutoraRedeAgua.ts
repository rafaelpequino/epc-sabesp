import { parseNumber, type KitDefinition, type KitField, type KitFieldOption, type KitMeasurementItem, type KitValues } from '../kitDefinition'

// Os campos espelham a aba "Kit" da planilha VCA_ADUTORA E REDE DE ÁGUA: o id de cada campo é o
// endereço da célula de entrada na coluna F, as seções são as categorias da coluna B e os rótulos
// e opções vêm da coluna C e das listas da aba "Prem.". As células da coluna F que são fórmulas
// (DN, DE, profundidade média, larguras e espessuras mínimas etc.) são calculadas pelo Excel e
// por isso não aparecem como campos.

const opts = (...values: string[]): KitFieldOption[] => values.map((value) => ({ value, label: value }))

const YES_NO = opts('SIM', 'NÃO')
const NOT_APPLICABLE = opts('-')
const MATERIALS = opts('FERRO FUNDIDO', 'AÇO', 'PRFV', 'PEAD', 'PVC-U', 'PVC-O', 'PVC-M DEFOFO')

const formatMeters = (value: number) => String(value).replace('.', ',')

// Diâmetros por material (DN; para PEAD, DE), em metros.
const DIAMETERS: Record<string, number[]> = {
  'FERRO FUNDIDO': [0.08, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.4, 1.5, 1.6, 1.8, 2],
  AÇO: [0.508, 0.6096, 0.7112, 0.762, 0.8128, 0.8636, 0.9144, 1.016, 1.0668, 1.2192, 1.524, 1.8288, 2.1336, 2.54],
  PRFV: [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.6, 1.8, 2],
  PEAD: [0.063, 0.09, 0.11, 0.16, 0.18, 0.2, 0.225, 0.25, 0.28, 0.315, 0.355, 0.4, 0.45, 0.5, 0.56, 0.63, 0.71, 0.8, 0.9, 1, 1.2, 1.4, 1.6],
  'PVC-U': [0.05, 0.075, 0.1],
  'PVC-O': [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
  'PVC-M DEFOFO': [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.6],
}

// Os tipos de conexão disponíveis dependem do material, que cai em um de três grupos.
type ConnectionGroup = 'flangeBolsa' | 'solda' | 'bolsa'
type ConnectionOptionsByGroup = Record<ConnectionGroup, string[]>

const CONNECTION_GROUP_BY_MATERIAL: Record<string, ConnectionGroup> = {
  'FERRO FUNDIDO': 'flangeBolsa',
  'PVC-O': 'flangeBolsa',
  'PVC-M DEFOFO': 'flangeBolsa',
  AÇO: 'solda',
  PEAD: 'solda',
  PRFV: 'bolsa',
  'PVC-U': 'bolsa',
}

function connectionOptions(material: string | undefined, byGroup: ConnectionOptionsByGroup): KitFieldOption[] {
  const group = CONNECTION_GROUP_BY_MATERIAL[material ?? '']
  return group ? opts(...byGroup[group]) : NOT_APPLICABLE
}

const CURVE_TYPES: ConnectionOptionsByGroup = {
  flangeBolsa: ['FLANGE', 'BOLSA', 'MISTA'],
  solda: ['SOLDA', 'MISTA'],
  bolsa: ['BOLSA', 'MISTA'],
}
const CURVE_MIXED_TYPES: ConnectionOptionsByGroup = { flangeBolsa: ['FLANGE', 'BOLSA'], solda: ['SOLDA'], bolsa: ['BOLSA'] }
const SLEEVE_TYPES: ConnectionOptionsByGroup = {
  flangeBolsa: ['JUNTA MECÂNICA', 'BOLSA', 'MISTA'],
  solda: ['SOLDA', 'MISTA'],
  bolsa: ['BOLSA', 'MISTA'],
}
const SLEEVE_MIXED_TYPES: ConnectionOptionsByGroup = { flangeBolsa: ['JUNTA MECÂNICA', 'BOLSA'], solda: ['SOLDA'], bolsa: ['BOLSA'] }

const CITIES = opts(
  'NÃO DETERMINADO (SOMENTE NA VALA)',
  'NÃO DETERMINADO (FAIXA DE ROLAMENTO)',
  'NÃO DETERMINADO (LARGURA DA VIA)',
  'ARUJÁ', 'BARUERI', 'BIRITIBA-MIRIM', 'CAIEIRAS', 'CAJAMAR', 'CARAPICUÍBA', 'COTIA', 'DIADEMA',
  'EMBU DAS ARTES', 'EMBU-GUAÇÚ', 'FERRAZ DE VASCONCELOS', 'FRANCISCO MORATO', 'FRANCO DA ROCHA',
  'GUARAREMA', 'GUARULHOS', 'ITAPECERICA DA SERRA', 'ITAPEVI', 'ITAQUAQUECETUBA', 'JANDIRA',
  'JUQUITIBA', 'MAIRIPORÃ', 'MAUÁ', 'OSASCO', 'PIRAPORA DO BOM JESUS', 'POÁ', 'RIBEIRÃO PIRES',
  'RIO GRANDE DA SERRA', 'SALESÓPOLIS', 'SANTA ISABEL', 'SANTANA DE PARNAÍBA', 'SANTO ANDRÉ',
  'SÃO BERNARDO DO CAMPO', 'SÃO LOURENÇO DA SERRA', 'SÃO PAULO', 'SUZANO', 'TABOÃO DA SERRA',
  'VARGEM GRANDE PAULISTA',
)

const TERRAIN_TYPES = opts(
  'SOLO - TERRENO FIRME E SECO',
  'SOLO - TERRENO FIRME E ABAIXO DO N.A.',
  'SOLO - TERRENO COMPRESSÍVEL E INSTÁVEL',
  'ROCHA BRANDA',
  'ROCHA COMPACTA',
)
const NETWORK_LOCATIONS = opts('PASSEIO', 'VIA PÚBLICA TERÇO', 'VIA PÚBLICA EIXO')
const ROAD_PAVEMENTS = opts('VIA EM PAVIMENTAÇÃO ASFÁLTICA', 'VIA EM PARALELEPÍPEDO', 'VIA EM BLOCO INTERTRAVADO', 'VIA EM TERRA')
const SIDEWALK_PAVEMENTS = opts('PASSEIO CIMENTADO', 'PASSEIO EM LADRILHO HIDRÁULICO', 'PASSEIO EM MOSAICO')
const TRAFFIC_TYPES = opts('TIPO A', 'TIPO B', 'TIPO C')
// A planilha restringe a lista conforme a profundidade mínima da vala, calculada pelo Excel.
const SHORING_TYPES = opts('SEM ESCORAMENTO', 'PONTALETES', 'CONTÍNUO', 'DESCONTÍNUO', 'ESPECIAL', 'METÁLICO-MADEIRA')

function select(id: string, label: string, options: KitFieldOption[] | ((values: KitValues) => KitFieldOption[]), defaultValue: string): KitField {
  return { id, type: 'select', label, options, defaultValue }
}

function number(id: string, label: string, defaultValue: string, required = false): KitField {
  return { id, type: 'number', label, defaultValue, required }
}

// TEMPORÁRIO: quantidades e preços fictícios até o cálculo real (a própria planilha) vir da API.
function calculateItems(values: KitValues): KitMeasurementItem[] {
  const n = (fieldId: string) => parseNumber(values[fieldId]) ?? 0
  const extension = n('F14')
  const trenchWidth = n('F28')
  const averageDepth = (n('F16') + n('F17')) / 2
  const recompositionWidth = n('F39')

  const excavation = extension * trenchWidth * averageDepth
  const sandSupport = extension * trenchWidth * n('F55')
  const envelope = extension * trenchWidth * n('F57')
  const backfill = Math.max(excavation - sandSupport - envelope, 0)
  const spoil = excavation * n('F31')
  const isAsphalt = values.F12 === 'VIA EM PAVIMENTAÇÃO ASFÁLTICA'
  const material = values.F7 || 'TUBO'
  const diameterM = n('F8')
  const diameterMm = Math.round(diameterM * 1000)

  const items: KitMeasurementItem[] = [
    { code: '01.03.01', description: 'Corte mecanizado de pavimento com serra diamantada', unit: 'M', quantity: isAsphalt ? extension * 2 : 0, unitPrice: 12.5 },
    { code: '02.01.10', description: 'Escavação mecanizada de vala em material de 1ª categoria', unit: 'M3', quantity: excavation, unitPrice: 35.5 },
    { code: '04.01.05', description: 'Fornecimento e execução de berço de apoio em areia comercial', unit: 'M3', quantity: sandSupport, unitPrice: 125 },
    { code: '04.02.10', description: 'Envoltória de tubulação com pó de pedra / areia', unit: 'M3', quantity: envelope, unitPrice: 95 },
    { code: '05.01.01', description: 'Reaterro compactado de vala com solo local', unit: 'M3', quantity: backfill, unitPrice: 42.1 },
    { code: '06.01.50', description: 'Carga, transporte e descarregamento de terra (bota-fora)', unit: 'M3xKM', quantity: spoil, unitPrice: 1.2 },
    { code: '07.02.15', description: 'Execução de base de brita graduada (BGS) para pavimentação', unit: 'M3', quantity: extension * recompositionWidth * n('F44'), unitPrice: 145 },
    { code: '07.05.30', description: 'Fornecimento e aplicação de Concreto Betuminoso Usinado a Quente (CBUQ)', unit: 'T', quantity: isAsphalt ? extension * recompositionWidth * n('F49') * 2.4 : 0, unitPrice: 850 },
    {
      code: `10.50.${material}`,
      description: `Fornecimento de Tubo ${material} Diâmetro ${diameterMm}mm`,
      unit: 'M',
      quantity: values.F15 === 'SIM' ? extension : 0,
      unitPrice: 40 + diameterMm * 0.5,
    },
    { code: '11.01.20', description: 'Assentamento de Tubulação em vala', unit: 'M', quantity: extension, unitPrice: 25.4 },
  ]

  return items
    .map((item) => ({ ...item, quantity: Math.round(item.quantity * 100) / 100 }))
    .filter((item) => item.quantity > 0)
}

const adutoraRedeAgua: KitDefinition = {
  identificationFieldId: 'project',
  extensionFieldId: 'F14',
  calculateItems,
  sections: [
    {
      id: 'identificacao',
      fields: [{ id: 'project', type: 'text', label: 'Identificação do trecho / FID', required: true, placeholder: 'Ex.: 1' }],
    },
    {
      id: 'local',
      title: 'Local',
      fields: [
        select('F5', 'TIPO DE TERRENO', TERRAIN_TYPES, 'SOLO - TERRENO COMPRESSÍVEL E INSTÁVEL'),
        select('F6', 'MUNICÍPIO', CITIES, 'NÃO DETERMINADO (FAIXA DE ROLAMENTO)'),
      ],
    },
    {
      id: 'tubulacao',
      title: 'Tubulação',
      fields: [
        select('F7', 'MATERIAL', MATERIALS, 'PVC-U'),
        select('F8', 'DIÂMETRO DO TUBO (M):', (values) => (DIAMETERS[values.F7] ?? []).map((diameter) => ({ value: formatMeters(diameter), label: formatMeters(diameter) })), '0,1'),
        select('F11', 'LOCALIZAÇÃO DA REDE:', NETWORK_LOCATIONS, 'VIA PÚBLICA TERÇO'),
        select('F12', 'TIPO DE PAVIMENTO', (values) => (values.F11 === 'PASSEIO' ? SIDEWALK_PAVEMENTS : ROAD_PAVEMENTS), 'VIA EM TERRA'),
        select('F13', 'TRÁFEGO:', TRAFFIC_TYPES, 'TIPO C'),
        number('F14', 'EXTENSÃO DA REDE (M):', '500', true),
        select('F15', 'FORNECIMENTO DE MATERIAL', YES_NO, 'SIM'),
      ],
    },
    {
      id: 'profundidade',
      title: 'Profundidade',
      fields: [number('F16', 'PROFUNDIDADE INICIAL (M):', '2'), number('F17', 'PROFUNDIDADE FINAL (M):', '5')],
    },
    {
      id: 'esgotamento',
      title: 'Esgotamento',
      fields: [
        select('F21', 'ESGOTAMENTO DE VALA?', YES_NO, 'NÃO'),
        select('F23', 'REBAIXAMENTO DE LENÇOL FREÁTICO', YES_NO, 'SIM'),
        select('F24', 'INCLUIR SEGUNDA LINHA DE REBAIXAMENTO?', (values) => (values.F23 === 'NÃO' ? opts('NÃO SE APLICA') : YES_NO), 'NÃO'),
        number('F25', 'REBAIXAMENTO DE LENÇOL FREÁTICO (%)', '100'),
        number('F26', 'MOBILIZAÇÃO DE EQUIPE E EQUIPAMENTOS PARA REBAIXAMENTO DE PONTEIRAS FILTRANTES - QTDE:', '1'),
      ],
    },
    {
      id: 'escavacao',
      title: 'Escavação',
      fields: [
        select('F27', 'TIPO DE ESCORAMENTO', SHORING_TYPES, 'CONTÍNUO'),
        number('F28', 'LARGURA DA VALA (M) - PROJETO', '1'),
        number('F31', 'DISTÂNCIA DE BOTA-FORA (KM)', '20'),
      ],
    },
    {
      id: 'reaterro',
      title: 'Reaterro',
      fields: [
        number('F32', 'ESPESSURA DE ATERRO C/ SOLO (M) - PROJETO', '2,6'),
        number('F34', 'TROCA DE SOLO (%)', '100'),
        number('F35', 'DISTÂNCIA DA JAZIDA DE EXPLORAÇÃO (KM)', '20'),
      ],
    },
    {
      id: 'pavimento',
      title: 'Pavimento',
      fields: [
        number('F36', 'MOBILIZAÇÃO DE EQUIPE E EQUIPAMENTOS PARA EXECUÇÃO DE FRESAGEM EM PAVIMENTO ASFÁLTICO - QTDE:', '1'),
        number('F39', 'LARGURA TOTAL DA FAIXA DE RECOMPOSIÇÃO (M) - PROJETO', '4'),
        number('F42', 'ESPESSURA DO REFORÇO DO SUBLEITO (M) - PROJETO', '0'),
        number('F44', 'ESPESSURA DA BASE (M) - PROJETO', '0'),
        number('F47', 'ESPESSURA DO BINDER (M) - PROJETO', '0'),
        number('F49', 'ESPESSURA DA CAPA ASFÁLTICA (M) - PROJETO', '0'),
      ],
    },
    {
      id: 'passeio',
      title: 'Passeio',
      fields: [number('F51', 'ESPESSURA DO PASSEIO (M) - LASTRO + CONTRAPISO + REVEST.: - PROJETO', '0')],
    },
    {
      id: 'vala-base',
      title: 'Vala - Base',
      fields: [
        number('F53', 'ESPESSURA DA SUBSTITUIÇÃO DO SOLO - BASE - PROJETO', '0,15'),
        number('F55', 'ESPESSURA DA CAMADA DE MATERIAL GRANULAR FINO - BASE - PROJETO', '0'),
        number('F57', 'ESPESSURA DA CAMADA DE MATERIAL GRANULAR FINO - ENVOLTÓRIA - PROJETO', '0,5'),
        number('F59', 'ESPESSURA DO LASTRO DRENANTE - BASE - PROJETO', '0'),
      ],
    },
    {
      id: 'canteiro',
      title: 'Canteiro',
      fields: [number('F66', 'CANTEIRO DE OBRAS (%)', '3')],
    },
    {
      id: 'passadicos',
      title: 'Passadiços',
      fields: [
        select('F67', 'PASSADIÇOS PARA PEDESTRES', YES_NO, 'SIM'),
        select('F68', 'PASSADIÇOS PARA VEÍCULOS', YES_NO, 'SIM'),
      ],
    },
    {
      id: 'escoramento-de-poste',
      title: 'Escoramento de poste',
      fields: [select('F69', 'ESCORAMENTO DE POSTES', YES_NO, 'SIM')],
    },
    {
      id: 'ancoragem',
      title: 'Ancoragem',
      fields: [
        number('F71', 'ANCORAGEM P/ DIÂM. ATÉ 100MM', '21'),
        number('F72', 'BLOCOS DE ANCORAGEM P/ CAP', '0'),
        number('F73', "BLOCOS DE ANCORAGEM P/ CURVA 11º15'", '0'),
        number('F74', "BLOCOS DE ANCORAGEM P/ CURVA 22º30'", '0'),
        number('F75', 'BLOCOS DE ANCORAGEM P/ CURVA 45º', '0'),
        number('F76', 'BLOCOS DE ANCORAGEM P/ CURVA 90º', '0'),
      ],
    },
    {
      id: 'conexoes-curva',
      title: 'Conexões - curva',
      fields: [
        select('F78', 'TIPO DE CONEXÃO - CURVA', (values) => connectionOptions(values.F7, CURVE_TYPES), 'MISTA'),
        select('F79', 'CONEXÃO MISTA', (values) => (values.F78 === 'MISTA' ? connectionOptions(values.F7, CURVE_MIXED_TYPES) : NOT_APPLICABLE), 'BOLSA'),
        number('F80', "CURVA 11º15'", '0'),
        number('F81', "CURVA 22º30'", '0'),
        number('F82', 'CURVA 45º', '5'),
        number('F83', 'CURVA 90º', '2'),
      ],
    },
    {
      id: 'conexoes-curva-2',
      title: 'Conexões - curva (continuação)',
      fields: [
        select('F84', 'MATERIAL', (values) => (values.F78 === 'MISTA' ? MATERIALS : NOT_APPLICABLE), 'FERRO FUNDIDO'),
        select('F85', 'TIPO DE CONEXÃO - CURVA', (values) => (values.F78 === 'MISTA' ? connectionOptions(values.F84, CURVE_MIXED_TYPES) : NOT_APPLICABLE), 'BOLSA'),
        number('F86', "CURVA 11º15'", '1'),
        number('F87', "CURVA 22º30'", '0'),
        number('F88', 'CURVA 45º', '4'),
        number('F89', 'CURVA 90º', '9'),
      ],
    },
    {
      id: 'conexoes-luva',
      title: 'Conexões - luva',
      fields: [
        select('F90', 'TIPO DE CONEXÃO - LUVA', (values) => connectionOptions(values.F7, SLEEVE_TYPES), 'MISTA'),
        select('F91', 'CONEXÃO MISTA', (values) => (values.F90 === 'MISTA' ? connectionOptions(values.F7, SLEEVE_MIXED_TYPES) : NOT_APPLICABLE), 'BOLSA'),
        select('F92', 'LUVA DE CORRER?', YES_NO, 'SIM'),
        number('F93', 'LUVA', '2'),
      ],
    },
    {
      id: 'conexoes-luva-2',
      title: 'Conexões - luva (continuação)',
      fields: [
        select('F94', 'MATERIAL', (values) => (values.F90 === 'MISTA' ? MATERIALS : NOT_APPLICABLE), 'FERRO FUNDIDO'),
        select('F95', 'TIPO DE CONEXÃO - LUVA', (values) => (values.F90 === 'MISTA' ? connectionOptions(values.F94, SLEEVE_MIXED_TYPES) : NOT_APPLICABLE), 'BOLSA'),
        select('F96', 'LUVA DE CORRER?', YES_NO, 'NÃO'),
        number('F97', 'LUVA', '5'),
      ],
    },
  ],
}

export default adutoraRedeAgua
