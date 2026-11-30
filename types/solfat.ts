import { Clientes } from "@/types/clientes";

export interface Solfat {
  id: number;
  nPacking: number;
  numOrdem: string;
  codRecurso: string;
  codCliente: number;
  dtEmissao: string;
  codItem: string;
  pLiquido: number;
  pBruto: number;
  m2: number;
  milheiros: number;
  qVolumes: number;
  qPallets: number;
  nSolFat: number;
  numPedido: string;
  descricao: string;
  comessa: string;
  classificacaoFiscal: string;
  clientes: Clientes;
  qtdBobina: number;
  // Define a unidade exibida no PDF da fatura. Valores do backend: "KG" ou "M2".
  // "KG" -> QTD vem de pLiquido; "M2" -> QTD vem de m2.
  unidadeCusto: string;
  // "Cod. Cliente": vai no campo da fatura e é exibido (somente leitura) na /lista.
  codFornecedor: string;
  // Vai no campo "Orden de Compra" da fatura.
  numOrdemCompraCliente: string;
  // Preço unitário (USD) sugerido pelo backend. Pré-preenche o campo manual
  // "USD" na /lista; o usuário ainda pode alterá-lo.
  precoUnitario?: number;
  // Campos manuais preenchidos pelo usuário na tela /lista
  tamanhoPalete?: string;
  m3?: number;
  usd?: string;
  // ID do solfat de origem quando este item foi criado por uma divisão de M².
  // Nunca enviado ao backend — usado só para restaurar valores ao excluir.
  _splitDe?: number;
}
