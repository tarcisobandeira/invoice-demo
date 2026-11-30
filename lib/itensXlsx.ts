/**
 * Exporta os itens de um invoice para .xlsx (botão "Excel" em /invoices), a partir do snapshot.
 * Tabela 1: uma linha por solfat. Tabela 2: agrupada igual à Fatura, com a coluna FATO.
 */
import type { InvoicePayload, InvoicePayloadLinha } from "@/types/invoice";
import { chaveLinhaFatura, parseNum } from "@/lib/invoicePdf";
import { agruparEmOrdem } from "@/lib/agrupar";
import { dataBr } from "@/lib/data";

// ── Tabela 1: itens (uma linha por solfat) ────────────────────────────────────
const COLUNAS = [
  "Nº Packing", "Nº Ordem", "Cód. Item", "Nº Pedido", "Descrição", "NCM",
  "Qtd Bobina", "Qtd Paletes", "Peso Líquido", "Peso Bruto", "M²", "M³",
  "Unid.", "Cód. Cliente", "Ordem de Compra", "USD",
] as const;

// ── Tabela 2: agrupada como a Fatura (OP + descrição + USD) ───────────────────
const COLUNAS_GRUPO = [
  "Nº OP", "MODELOS", "Cód. Item", "Ordem Cliente", "USD", "Qtde Palet",
  "NCM", "Peso Líquido", "Peso Bruto", "M²", "FATO", "Pedido",
] as const;

// Larguras (em caracteres) por índice de coluna. As duas tabelas dividem os
// mesmos índices; valores escolhidos para deixar legível a descrição em ambas
// (col. 1 = MODELOS na tabela 2; col. 4 = Descrição na tabela 1).
const LARGURAS = [12, 38, 14, 14, 40, 12, 12, 13, 14, 13, 10, 8, 8, 13, 16, 11];

// Agrupa os itens com a mesma chave da Fatura PDF (OP + descrição + USD). Para
// colunas não somadas usa o 1º valor do grupo. FATO = Σm² ÷ Σpeso líquido.
function agruparComoFatura(linhas: InvoicePayloadLinha[]) {
  return agruparEmOrdem(linhas, chaveLinhaFatura).map((itens) => {
    const first = itens[0];
    const somaPLiq = itens.reduce((s, l) => s + l.pLiquido, 0);
    const somaM2 = itens.reduce((s, l) => s + l.m2, 0);
    return {
      numOrdem: first.numOrdem ?? "",
      descricao: first.descricao,
      codItem: first.codItem ?? "",
      ordemCliente: first.numOrdemCompraCliente,
      usd: parseNum(first.usd),
      qPallets: itens.reduce((s, l) => s + l.qPallets, 0),
      ncm: first.classificacaoFiscal,
      pLiquido: somaPLiq,
      pBruto: itens.reduce((s, l) => s + l.pBruto, 0),
      m2: somaM2,
      fato: somaPLiq > 0 ? somaM2 / somaPLiq : 0,
      numPedido: first.numPedido ?? "",
    };
  });
}

// Gera e baixa um .xlsx com: cabeçalho do invoice, a tabela de itens (uma linha
// por solfat) com linha TOTAL, e — 3 linhas abaixo — uma tabela agrupada como a
// Fatura, com a coluna FATO (Σm² ÷ Σpeso líquido) e sua própria linha TOTAL.
// Tudo a partir do snapshot (payload); nenhuma chamada ao backend.
export async function baixarItensXlsx(payload: InvoicePayload): Promise<void> {
  const XLSX = await import("xlsx");
  const { modal, linhas } = payload;

  const soma = (get: (l: InvoicePayloadLinha) => number) =>
    linhas.reduce((s, l) => s + get(l), 0);

  // Cabeçalho: pares rótulo/valor em duas colunas.
  const aoa: (string | number)[][] = [
    ["Nº EXP:", payload.numeroExp, "", "Incoterm:", modal.incoterm],
    ["Importador:", modal.importadorNome, "", "Transporte:", modal.via],
    ["Prazo:", `${modal.prazoDias} dias`, "", "Data:", dataBr(payload.geradoEm)],
    [],
  ];

  // ── Tabela 1: itens ─────────────────────────────────────────────────────────
  aoa.push([...COLUNAS]);
  for (const l of linhas) {
    aoa.push([
      l.nPacking ?? "",
      l.numOrdem ?? "",
      l.codItem ?? "",
      l.numPedido ?? "",
      l.descricao,
      l.classificacaoFiscal,
      l.qtdBobina,
      l.qPallets,
      l.pLiquido,
      l.pBruto,
      l.m2,
      l.m3,
      l.unidadeCusto,
      l.codFornecedor,
      l.numOrdemCompraCliente,
      parseNum(l.usd),
    ]);
  }
  aoa.push([
    "TOTAL", "", "", "", "", "",
    soma((l) => l.qtdBobina),
    soma((l) => l.qPallets),
    soma((l) => l.pLiquido),
    soma((l) => l.pBruto),
    soma((l) => l.m2),
    soma((l) => l.m3),
    "", "", "",
    soma((l) => parseNum(l.usd)),
  ]);

  // ── 3 linhas de separação ───────────────────────────────────────────────────
  aoa.push([], [], []);

  // ── Tabela 2: agrupada por descrição ────────────────────────────────────────
  const grupos = agruparComoFatura(linhas);
  aoa.push([...COLUNAS_GRUPO]);
  const grupoInicio = aoa.length; // 1ª linha de dados do grupo (0-based)
  for (const g of grupos) {
    aoa.push([
      g.numOrdem, g.descricao, g.codItem, g.ordemCliente, g.usd,
      g.qPallets, g.ncm, g.pLiquido, g.pBruto, g.m2, g.fato, g.numPedido,
    ]);
  }
  aoa.push([
    "TOTAL", "", "", "", "",
    soma((l) => l.qPallets),
    "",
    soma((l) => l.pLiquido),
    soma((l) => l.pBruto),
    soma((l) => l.m2),
    "", "",
  ]);
  const grupoFim = aoa.length - 1; // inclui a linha TOTAL do grupo

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = LARGURAS.map((wch) => ({ wch }));

  // Formatos numéricos da tabela 2 (só células numéricas; texto é ignorado).
  // O código de formato usa "." decimal / "," milhar; o Excel localiza para pt-BR.
  const formatar = (col: number, z: string) => {
    for (let r = grupoInicio; r <= grupoFim; r++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c: col })];
      if (cell && cell.t === "n") cell.z = z;
    }
  };
  formatar(4, "0.000000");   // USD (6 casas, como na planilha de referência)
  formatar(5, "0");          // Qtde Palet (inteiro)
  formatar(7, "#,##0.0000"); // Peso Líquido (4 casas)
  formatar(8, "#,##0.0000"); // Peso Bruto (4 casas)
  formatar(9, "0.0000");     // M² (4 casas)
  formatar(10, "0.00000");   // FATO (5 casas)

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Itens");

  const nome = `Itens EXP ${payload.numeroExp.replace("/", "-")}.xlsx`;
  XLSX.writeFile(wb, nome);
}
