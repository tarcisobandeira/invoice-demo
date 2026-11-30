"use client";
/**
 * Uma linha da tabela da /lista (ListaRow): alça para arrastar e agrupar em palete, campos editáveis
 * (Ordem Cliente e USD só na própria linha; Tamanho Palete e M³ em cascata para as linhas abaixo) e excluir.
 */

import { Solfat } from "@/types/solfat";

export const thBase = "border border-gray-300 px-2 py-1 text-center font-semibold whitespace-nowrap";
export const tdBase = "border border-gray-200 px-2 py-1 whitespace-nowrap text-center";
export const tdInput = "border border-gray-200 px-1 py-0.5 text-right";

// Tailwind class strings completas para o JIT detectar
export const PALET_ROW_STYLES = [
  "bg-blue-100 hover:bg-blue-200 border-l-4 border-blue-400",
  "bg-emerald-100 hover:bg-emerald-200 border-l-4 border-emerald-400",
];

export const PALET_BADGE_STYLES = [
  "bg-blue-500",
  "bg-emerald-500",
];

export interface ListaRowProps {
  solfat: Solfat;
  numOrdem: string;
  groupRowCount: number;
  isFirstInGroup: boolean;
  cascadeIds: (fromId: number) => number[];
  removeSolfat: (id: number) => void;
  bulkUpdateSolfatFields: (ids: number[], fields: Partial<Solfat>) => void;
  // Palete (merge)
  paletColorIndex: number;
  paletLabel: string;
  isMergeTarget: boolean;
  isMergeDragging: boolean;
  onMergeDragStart: (e: React.DragEvent) => void;
  onMergeDragEnd: () => void;
  onMergeOver: (e: React.DragEvent) => void;
  onMergeLeave: (e: React.DragEvent) => void;
  onMergeDrop: (e: React.DragEvent) => void;
  onSplit: () => void;
  onSplitM2: () => void;
}

export function ListaRow({
  solfat,
  numOrdem,
  groupRowCount,
  isFirstInGroup,
  cascadeIds,
  removeSolfat,
  bulkUpdateSolfatFields,
  paletColorIndex,
  paletLabel,
  isMergeTarget,
  isMergeDragging,
  onMergeDragStart,
  onMergeDragEnd,
  onMergeOver,
  onMergeLeave,
  onMergeDrop,
  onSplit,
  onSplitM2,
}: ListaRowProps) {
  const isSplit = solfat.id < 0;
  const rowClass = [
    paletColorIndex >= 0
      ? PALET_ROW_STYLES[paletColorIndex]
      : isSplit
        ? "bg-violet-50 hover:bg-violet-100"
        : "bg-gray-100 hover:bg-gray-200",
    isSplit ? "border-l-4 border-violet-400" : "",
    isMergeTarget && !isMergeDragging ? "outline outline-2 outline-blue-400" : "",
  ]
    .filter(Boolean)
    .join(" ");

  // Campo manual obrigatório — destacado em âmbar quando vazio
  const usdVazio = !(solfat.usd ?? "").trim();
  const inputBase = "w-full rounded px-1 focus:outline-none text-right";
  const obrigatorioVazio = "bg-amber-200 ring-1 ring-amber-400";

  return (
    <tr
      className={rowClass}
      onDragOver={onMergeOver}
      onDragLeave={onMergeLeave}
      onDrop={onMergeDrop}
    >
      {/* Alça de agrupamento de palete */}
      <td
        draggable
        onDragStart={onMergeDragStart}
        onDragEnd={onMergeDragEnd}
        title="Arraste para agrupar em palete"
        className="border border-gray-200 px-2 py-1 text-center text-gray-400 hover:text-blue-500 select-none cursor-grab active:cursor-grabbing"
      >
        ⊕
      </td>

      {/* Indicador de palete / split */}
      <td className="border border-gray-200 px-2 py-1 text-center">
        <div className="flex items-center justify-center gap-1">
          {isSplit && (
            <span className="inline-block rounded px-1.5 py-0.5 text-white text-xs font-bold bg-violet-400">
              ÷
            </span>
          )}
          {paletColorIndex >= 0 ? (
            <>
              <span
                className={`inline-block rounded px-1.5 py-0.5 text-white text-xs font-bold ${PALET_BADGE_STYLES[paletColorIndex]}`}
              >
                {paletLabel}
              </span>
              <button
                onClick={onSplit}
                title="Separar do palete"
                className="text-gray-400 hover:text-red-500 text-xs leading-none"
              >
                ✕
              </button>
            </>
          ) : (
            !isSplit && <span className="text-gray-400 text-xs">—</span>
          )}
        </div>
      </td>

      {/* Nº OP — célula mesclada verticalmente */}
      {isFirstInGroup && (
        <td
          rowSpan={groupRowCount}
          className="border border-gray-200 px-2 py-1 text-center font-semibold bg-gray-100 align-middle whitespace-nowrap"
        >
          {numOrdem}
        </td>
      )}

      <td className={tdBase}>{solfat.nPacking}</td>
      <td className={`${tdBase} overflow-hidden text-left`}>{solfat.descricao}</td>
      <td className={tdBase}>{solfat.codItem}</td>
      <td className={tdBase}>{solfat.m2?.toLocaleString("pt-BR")}</td>
      <td className={tdBase}>{solfat.qPallets}</td>
      <td className={tdBase}>{solfat.qtdBobina}</td>
      <td className={tdBase}>{solfat.pLiquido?.toLocaleString("pt-BR")}</td>
      <td className={tdBase}>{solfat.pBruto?.toLocaleString("pt-BR")}</td>

      {/* Conversão — calculado: M² / Peso Líquido */}
      <td className={`${tdBase} text-right`}>
        {solfat.pLiquido
          ? (solfat.m2 / solfat.pLiquido).toLocaleString("pt-BR", {
              minimumFractionDigits: 6,
              maximumFractionDigits: 6,
            })
          : "—"}
      </td>

      <td className={tdBase}>{solfat.classificacaoFiscal}</td>
      <td className={tdBase}>{solfat.numPedido}</td>

      {/* Cód. Cliente — do backend (codFornecedor), somente leitura */}
      <td className={tdBase}>{solfat.codFornecedor}</td>

      {/* Ordem Cliente — editável, sem cascata */}
      <td className={tdInput}>
        <input
          type="text"
          value={solfat.numOrdemCompraCliente ?? ""}
          onChange={(e) =>
            bulkUpdateSolfatFields([solfat.id], { numOrdemCompraCliente: e.target.value })
          }
          className={`${inputBase} bg-white`}
        />
      </td>

      {/* USD — manual, cascata */}
      <td className={tdInput}>
        <div className="flex items-center gap-0.5">
          <input
            type="text"
            value={solfat.usd ?? ""}
            onChange={(e) =>
              bulkUpdateSolfatFields([solfat.id], { usd: e.target.value })
            }
            className={`${inputBase} flex-1 ${usdVazio ? obrigatorioVazio : "bg-white"}`}
            placeholder="0,00"
          />
          {/* botão de divisão por M² — oculto até ser habilitado */}
          {false && solfat.id > 0 && (
            <button
              onClick={onSplitM2}
              title="Dividir item por M²"
              className="shrink-0 text-gray-400 hover:text-blue-500 text-sm leading-none px-0.5"
            >
              ÷
            </button>
          )}
        </div>
      </td>

      {/* Tamanho Palete — editável, cascata */}
      <td className={tdInput}>
        <input
          type="text"
          value={solfat.tamanhoPalete ?? "780x1.250x800"}
          onChange={(e) =>
            bulkUpdateSolfatFields(cascadeIds(solfat.id), { tamanhoPalete: e.target.value })
          }
          className={`${inputBase} bg-white`}
          placeholder="780x1.250x800"
        />
      </td>

      {/* M³ — editável, cascata */}
      <td className={tdInput}>
        <input
          type="text"
          value={solfat.m3 !== undefined ? String(solfat.m3) : "0,78"}
          onChange={(e) =>
            bulkUpdateSolfatFields(cascadeIds(solfat.id), {
              m3: e.target.value === "" ? undefined : Number(e.target.value.replace(",", ".")),
            })
          }
          className={`${inputBase} bg-white`}
          placeholder="0,78"
        />
      </td>

      <td className="border border-gray-200 px-2 py-1 text-center">
        <button
          onClick={() => removeSolfat(solfat.id)}
          aria-label={`Excluir solfat ${solfat.nPacking}`}
          className="rounded bg-red-500 px-3 py-0.5 text-xs font-semibold text-white hover:bg-red-600 active:bg-red-700"
        >
          ✕
        </button>
      </td>
    </tr>
  );
}
