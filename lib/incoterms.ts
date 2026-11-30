// Lista de Incoterms (2020) usada no dropdown do InfoModal e exibida no PDF da
// Fatura (quadro FORMA DE PAGO). Fonte única pra dropdown e PDF não divergirem.

export interface Incoterm {
  code: string; // "FOB"
  nome: string; // "Free on Board"
  grupo: string; // agrupamento no dropdown
}

export const INCOTERM_GRUPOS = [
  "Qualquer Modal (Multimodal)",
  "Aquaviário (Marítimo/Fluvial)",
] as const;

export const INCOTERMS: Incoterm[] = [
  { code: "EXW", nome: "Ex Works", grupo: INCOTERM_GRUPOS[0] },
  { code: "FCA", nome: "Free Carrier", grupo: INCOTERM_GRUPOS[0] },
  { code: "CPT", nome: "Carriage Paid To", grupo: INCOTERM_GRUPOS[0] },
  { code: "CIP", nome: "Carriage and Insurance Paid To", grupo: INCOTERM_GRUPOS[0] },
  { code: "DAP", nome: "Delivered at Place", grupo: INCOTERM_GRUPOS[0] },
  { code: "DPU", nome: "Delivered at Place Unloaded", grupo: INCOTERM_GRUPOS[0] },
  { code: "DDP", nome: "Delivered Duty Paid", grupo: INCOTERM_GRUPOS[0] },
  { code: "FAS", nome: "Free Alongside Ship", grupo: INCOTERM_GRUPOS[1] },
  { code: "FOB", nome: "Free on Board", grupo: INCOTERM_GRUPOS[1] },
  { code: "CFR", nome: "Cost and Freight", grupo: INCOTERM_GRUPOS[1] },
  { code: "CIF", nome: "Cost, Insurance and Freight", grupo: INCOTERM_GRUPOS[1] },
];
