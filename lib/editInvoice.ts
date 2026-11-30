import type { Solfat } from "@/types/solfat";
import type { Clientes } from "@/types/clientes";
import type { InvoicePayload, InvoicePayloadLinha } from "@/types/invoice";
import { agruparEmOrdem } from "@/lib/agrupar";

// Reconstrução do estado da tela /lista a partir de um snapshot salvo, para
// reabrir o documento em modo de edição.

// Monta um Solfat a partir de uma linha do snapshot. Campos de exibição que não
// existem em snapshots antigos (nPacking, numOrdem, codItem, numPedido) ficam
// vazios; os editáveis e os que vão no PDF vêm todos do snapshot.
export function solfatFromLinha(l: InvoicePayloadLinha): Solfat {
  return {
    id: l.solfatId,
    nPacking: l.nPacking ?? 0,
    numOrdem: l.numOrdem ?? "",
    codRecurso: "",
    codCliente: 0,
    dtEmissao: "",
    codItem: l.codItem ?? "",
    pLiquido: l.pLiquido,
    pBruto: l.pBruto,
    m2: l.m2,
    milheiros: 0,
    qVolumes: 0,
    qPallets: l.qPallets,
    nSolFat: 0,
    numPedido: l.numPedido ?? "",
    descricao: l.descricao,
    comessa: "",
    classificacaoFiscal: l.classificacaoFiscal,
    clientes: {} as Clientes,
    qtdBobina: l.qtdBobina,
    unidadeCusto: l.unidadeCusto,
    codFornecedor: l.codFornecedor,
    numOrdemCompraCliente: l.numOrdemCompraCliente,
    tamanhoPalete: l.tamanhoPalete,
    m3: l.m3,
    usd: l.usd,
  };
}

export function selectionFromPayload(p: InvoicePayload): Solfat[] {
  return p.linhas.map(solfatFromLinha);
}

// Restaura o agrupamento de paletes pelos paleteId salvos, preservando a ordem
// de aparição.
export function paletsFromPayload(p: InvoicePayload): { id: string; rowIds: number[] }[] {
  return agruparEmOrdem(p.linhas, (l) => l.paleteId).map((linhas) => ({
    id: linhas[0].paleteId,
    rowIds: linhas.map((l) => l.solfatId),
  }));
}
