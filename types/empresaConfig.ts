// Configuração da empresa exportadora — valores que aparecem fixos nos PDFs e
// que agora podem ser editados na administração. Ficam no backend (compartilhados
// por todos os usuários); o DEFAULT abaixo é o fallback caso o backend não
// responda (dados fictícios da demo, iguais a lib/mock/data/empresa.json).

import { INCOTERMS, type Incoterm } from "@/lib/incoterms";

export interface DadoBancario {
  label: string;
  value: string;
}

export interface EmpresaConfig {
  // Bloco "Exportador" (uma linha por posição; a 1ª aparece em negrito no PDF).
  exportador: string[];
  // Local de Embarque / Origem — usado nos dois PDFs.
  localEmbarque: string;
  // Dados bancários (bloco da fatura).
  dadosBancarios: DadoBancario[];
  // Lista de Incoterms do dropdown do modal (regras globais podem mudar).
  incoterms: Incoterm[];
}

export const DEFAULT_EMPRESA_CONFIG: EmpresaConfig = {
  exportador: [
    "EMBALAGENS HORIZONTE LTDA.",
    "Rod. dos Bandeirantes, km 98 - Distrito Industrial",
    "Campinas, SP - Brasil",
    "CEP 13000-000",
    "CNPJ - 00.000.000/0001-00",
  ],
  localEmbarque: "CAMPINAS - SP / Brasil",
  dadosBancarios: [
    { label: "Account with:", value: "Example International Bank (Intermediary Bank)" },
    { label: "Swift Code:", value: "EXAMUS00XXX - ABA: 000000000 (Intermediary Bank)" },
    { label: "Account nr:", value: "000000000 (Intermediary Bank)" },
    { label: "In favor of:", value: "Banco Exemplo S.A. - Swift code: BEXMBRSPXXX" },
    { label: "IBAN:", value: "BR00 0000 0000 0000 0000 0000 000X 0" },
    { label: "Beneficiario:", value: "Embalagens Horizonte Ltda." },
  ],
  incoterms: INCOTERMS,
};

// Normaliza o que vem do backend, preenchendo com o default o que faltar.
export function normalizeEmpresaConfig(raw: Partial<EmpresaConfig> | null | undefined): EmpresaConfig {
  const d = DEFAULT_EMPRESA_CONFIG;
  if (!raw) return d;
  return {
    exportador: raw.exportador?.length ? raw.exportador : d.exportador,
    localEmbarque: raw.localEmbarque ?? d.localEmbarque,
    dadosBancarios: raw.dadosBancarios?.length ? raw.dadosBancarios : d.dadosBancarios,
    incoterms: raw.incoterms?.length ? raw.incoterms : d.incoterms,
  };
}
