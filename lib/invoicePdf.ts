/**
 * Converte o snapshot salvo (InvoicePayload) nos dados do Romaneio e da Fatura Comercial.
 * Agrupamentos e totais são sempre recalculados aqui — o payload guarda só as linhas.
 */
import type { InvoicePayload, InvoicePayloadLinha } from "@/types/invoice";
import type { RomaneioData, PdfRow } from "@/components/romaneio/RomaneioPDF";
import type { FaturaData, FaturaRow } from "@/components/fatura/FaturaPDF";
import type { EmpresaConfig } from "@/types/empresaConfig";
import { naladiFromNcm } from "@/lib/naladi";
import { agruparEmOrdem } from "@/lib/agrupar";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

// ISO "YYYY-MM-DD" ou "YYYY-MM-DDTHH:mm:ss" -> "CIDADE, D de Mes de YYYY"
// (só a data; sem Date, evita shift de fuso).
export function fechaFromIso(iso: string, cidade: string): string {
  const datePart = (iso || "").split(/[T ]/)[0];
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return "";
  return `${cidade}, ${d} de ${MESES[m - 1]} de ${y}`;
}

// Cidade da "Fecha" dos PDFs: o trecho antes do " - " no Local de Embarque da
// config ("CAMPINAS - SP / Brasil" -> "CAMPINAS").
export function cidadeEmbarque(config: EmpresaConfig): string {
  return (config.localEmbarque.split(" - ")[0] ?? "").trim().toUpperCase();
}

// Converte string monetária pt-BR ("7.245,22") em número.
export function parseNum(s?: string): number {
  const n = Number((s ?? "").replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

// Chave de uma linha da Fatura (e da tabela agrupada do Excel): mesmo modelo com
// OP ou preço diferente vira linha separada.
export function chaveLinhaFatura(l: InvoicePayloadLinha): string {
  return `${l.numOrdem ?? ""}|${l.descricao ?? ""}|${l.usd ?? ""}`;
}

// Monta os dados do Romaneio a partir do snapshot. Totais e agrupamento de
// paletes são recalculados aqui (não são salvos no payload).
export function buildRomaneioData(
  payload: InvoicePayload,
  logoUrl: string,
  config: EmpresaConfig
): RomaneioData {
  const { modal, linhas } = payload;

  // Agrupa por paleteId, numerando na ordem da 1ª aparição.
  // Agrupamentos com qPallets = 0 não recebem número (paletNumero = 0 = "-" no PDF).
  let paletNum = 0;
  const rows: PdfRow[] = agruparEmOrdem(linhas, (l) => l.paleteId).flatMap((paletLinhas) => {
    const qPalletsTotal = paletLinhas.reduce((s, l) => s + l.qPallets, 0);
    const numero = qPalletsTotal > 0 ? ++paletNum : 0;
    return paletLinhas.map((l, i) => ({
      qtdBobina: l.qtdBobina,
      paletNumero: numero,
      isFirstInGroup: i === 0,
      descricao: l.descricao,
      pLiquido: l.pLiquido,
      pBruto: l.pBruto,
    }));
  });

  return {
    expNumero: modal.expNumero,
    localDesembarque: modal.localDesembarque,
    importadorNome: modal.importadorNome,
    importadorDoc: modal.importadorDoc,
    importadorEndereco: modal.importadorEndereco,
    importadorTelefone: modal.importadorTelefone,
    rows,
    totalBobinas: linhas.reduce((a, l) => a + (l.qtdBobina ?? 0), 0),
    totalPaletes: linhas.reduce((a, l) => a + (l.qPallets ?? 0), 0),
    totalM3: linhas.reduce((a, l) => a + (l.m3 ?? 0.78) * l.qPallets, 0),
    totalPLiquido: linhas.reduce((a, l) => a + (l.pLiquido ?? 0), 0),
    totalPBruto: linhas.reduce((a, l) => a + (l.pBruto ?? 0), 0),
    fecha: fechaFromIso(payload.geradoEm, cidadeEmbarque(config)),
    logoUrl,
    exportador: config.exportador,
    localEmbarque: config.localEmbarque,
  };
}

// Monta os dados da Fatura a partir do snapshot. NALADI, país, QTD/UNIT e totais
// são recalculados aqui.
export function buildFaturaData(
  payload: InvoicePayload,
  logoUrl: string,
  config: EmpresaConfig
): FaturaData {
  const { modal, linhas } = payload;

  // A Fatura agrupa as linhas por OP + descrição + USD, preservando a ordem da
  // 1ª aparição: mesmo modelo com OP ou preço diferente gera linha separada.
  // QTD e SUBTOTAL são somados dentro do grupo; os demais campos vêm do 1º item.
  const rows: FaturaRow[] = agruparEmOrdem(linhas, chaveLinhaFatura).map((itens) => {
    const first = itens[0];
    const unit = first.unidadeCusto || "KG";
    const ehM2 = unit.toUpperCase() === "M2";
    const qtd = itens.reduce((a, l) => a + (ehM2 ? (l.m2 ?? 0) : (l.pLiquido ?? 0)), 0);
    const precioUnit = parseNum(first.usd);
    return {
      qtd,
      unit,
      codCliente: first.codFornecedor ?? "",
      ordenCompra: first.numOrdemCompraCliente ?? "",
      descricao: first.descricao,
      ncm: first.classificacaoFiscal ?? "",
      naladi: naladiFromNcm(first.classificacaoFiscal ?? ""),
      precioUnit,
      subTotal: qtd * precioUnit,
    };
  });
  const subTotal = rows.reduce((a, r) => a + r.subTotal, 0);
  const desconto = modal.desconto ?? 0;
  const totalComDesconto = Math.max(0, subTotal - desconto);

  const importador: FaturaData["importador"] = {
    nome: modal.importadorNome,
    doc: modal.importadorDoc,
    endereco: modal.importadorEndereco,
    telefone: modal.importadorTelefone,
  };
  // localDesembarque vem como "CIDADE - PAÍS"; o país é o trecho final.
  const paisDestino = (modal.localDesembarque.split(" - ").pop() ?? "").trim();

  return {
    tipo: "FACTURA COMMERCIAL",
    expNumero: modal.expNumero,
    importador,
    consignatario: importador,
    notificado: importador,
    rows,
    totalPesoNeto: linhas.reduce((a, l) => a + (l.pLiquido ?? 0), 0),
    totalPesoBruto: linhas.reduce((a, l) => a + (l.pBruto ?? 0), 0),
    totalBobinas: linhas.reduce((a, l) => a + (l.qtdBobina ?? 0), 0),
    totalPaletes: linhas.reduce((a, l) => a + (l.qPallets ?? 0), 0),
    totalM3: linhas.reduce((a, l) => a + (l.m3 ?? 0.78) * l.qPallets, 0),
    subTotal,
    despesas: 0,
    desconto,
    flete: 0,
    seguro: 0,
    totalMLE: totalComDesconto,
    totalMCV: totalComDesconto,
    formaPago: `Cobranza a ${modal.prazoDias} días del Conocimiento de Embarque`,
    incoterm: modal.incoterm, // só a sigla no PDF (ex.: "DAP")
    via: modal.via,
    localDesembarque: modal.localDesembarque,
    paisDestino,
    fecha: fechaFromIso(payload.geradoEm, cidadeEmbarque(config)),
    logoUrl,
    exportador: config.exportador,
    localEmbarque: config.localEmbarque,
    dadosBancarios: config.dadosBancarios,
  };
}
