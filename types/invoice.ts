export interface Invoice {
  id: number; // Long
  numeroExp: string; // "040/2026"
  payload: string; // snapshot serializado (JSON string) — ver InvoicePayload
  versaoTemplate: number; // Integer
  alteradoEm: string; // LocalDateTime — última geração/alteração; ISO "YYYY-MM-DDTHH:mm:ss"
  alteradoPor: string | null; // quem gerou/alterou por último
  criadoPor: string | null; // quem criou (não muda em edições)
  criadoEm: string; // preenchido pelo banco na criação; ISO com data+hora
  status: string | null; // null = sem status; senão INVOICE_STATUS (APROVADO/ERRADO/REFAZER)
}

// Status únicos de conferência do invoice. `null`/"" = ainda sem status.
export const INVOICE_STATUS = ["APROVADO", "ERRADO", "REFAZER"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUS)[number];

// ── Conteúdo serializado em Invoice.payload ───────────────────────────────────
// Snapshot dos inputs já resolvidos (não IDs, não totais) para regerar Romaneio
// + Fatura idênticos por Nº EXP. O backend NÃO interpreta — só guarda a string.
// Totais, NALADI, país e Fecha são recalculados na regeneração.

// Dados do modal (iguais para os 2 PDFs).
export interface InvoicePayloadModal {
  expNumero: string;
  prazoDias: string;
  via: string;
  incoterm: string; // código do Incoterm (ex.: "FOB")
  desconto?: number; // desconto em USD abatido do total da fatura (default 0)
  objIdCliente?: number | null; // p/ carregar os endereços na edição (snapshots antigos não têm)
  localDesembarque: string; // "CIDADE - PAÍS"
  importadorNome: string;
  importadorDoc: string;
  importadorEndereco: string;
  importadorTelefone: string;
}

// Uma linha por solfat; a ordem do array preserva a ordem no PDF.
export interface InvoicePayloadLinha {
  solfatId: number; // origem (debug); não usado na regeneração
  paleteId: string; // linhas com o mesmo id formam o mesmo palete no Romaneio
  // Campos de exibição da tabela /lista — não vão no PDF, mas permitem reabrir a
  // tela de edição fielmente. Opcionais: snapshots antigos não os têm.
  nPacking?: number;
  numOrdem?: string;
  codItem?: string;
  numPedido?: string;
  descricao: string;
  qtdBobina: number;
  qPallets: number;
  pLiquido: number;
  pBruto: number;
  m2: number;
  m3: number;
  unidadeCusto: string; // "KG" | "M2" — define QTD/UNIT da Fatura
  codFornecedor: string; // COD. CLIENTE (Fatura)
  numOrdemCompraCliente: string; // ORDEN DE COMPRA (Fatura)
  classificacaoFiscal: string; // NCM; NALADI derivado por mapa
  usd: string; // preço unit. USD (pt-BR, ex. "7,52")
  tamanhoPalete: string; // manual (reservado; pode vir vazio)
}

export interface InvoicePayload {
  numeroExp: string;
  versaoTemplate: number;
  geradoEm: string; // ISO "YYYY-MM-DDTHH:mm:ss" — a Fecha usa só a data
  modal: InvoicePayloadModal;
  linhas: InvoicePayloadLinha[];
}

// Versão do gerador que criou o PDF (vai em Invoice.versaoTemplate / payload).
export const VERSAO_TEMPLATE = 1;

// Corpo enviado ao POST save/invoice ao criar um novo snapshot.
// id (gerado pelo backend), criadoEm (preenchido pela tabela) e status (nasce
// null, sem conferência) não são enviados.
export type NovoInvoice = Omit<Invoice, "id" | "criadoEm" | "status">;

// Corpo enviado ao POST update/invoice ao editar um invoice existente.
// Só o que a edição muda; id/criadoEm/criadoPor/status ficam intactos no banco.
export type AtualizaInvoice = Pick<
  Invoice,
  "numeroExp" | "payload" | "versaoTemplate" | "alteradoEm" | "alteradoPor"
>;

// O DTO de listagem (Invoice_Response no backend, GET lista/invoice) tem os
// mesmos campos do Invoice, então a listagem reutiliza a própria interface.
