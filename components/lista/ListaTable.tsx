"use client";
/**
 * Tabela editável da /lista: linhas agrupadas por OP consecutiva (célula Nº OP mesclada), cores de palete
 * e rodapé com os totais. A edição de cada linha fica em ListaRow.
 */

import { Solfat } from "@/types/solfat";
import { ListaRow, thBase } from "@/components/lista/SortableRow";

function groupConsecutive(solfats: Solfat[]): { numOrdem: string; rows: Solfat[] }[] {
  const groups: { numOrdem: string; rows: Solfat[] }[] = [];
  for (const solfat of solfats) {
    const last = groups[groups.length - 1];
    if (last && last.numOrdem === solfat.numOrdem) {
      last.rows.push(solfat);
    } else {
      groups.push({ numOrdem: solfat.numOrdem, rows: [solfat] });
    }
  }
  return groups;
}

interface ListaTableProps {
  groups: { numOrdem: string; rows: Solfat[] }[];
  cascadeIds: (fromId: number) => number[];
  removeSolfat: (id: number) => void;
  bulkUpdateSolfatFields: (ids: number[], fields: Partial<Solfat>) => void;
  totalM2: number;
  totalPallets: number;
  totalPLiquido: number;
  totalPBruto: number;
  totalBobina: number;
  // Palete (merge)
  rowPaletData: Record<number, { colorIndex: number; label: string }>;
  mergeDraggingId: number | null;
  mergeHoverId: number | null;
  onMergeDragStart: (rowId: number, e: React.DragEvent) => void;
  onMergeDragEnd: () => void;
  onMergeHover: (rowId: number | null) => void;
  onMerge: (fromRowId: number, toRowId: number) => void;
  onSplit: (rowId: number) => void;
  onSplitM2: (rowId: number) => void;
}

export function ListaTable({
  groups,
  cascadeIds,
  removeSolfat,
  bulkUpdateSolfatFields,
  totalM2,
  totalPallets,
  totalPLiquido,
  totalPBruto,
  totalBobina,
  rowPaletData,
  mergeDraggingId,
  mergeHoverId,
  onMergeDragStart,
  onMergeDragEnd,
  onMergeHover,
  onMerge,
  onSplit,
  onSplitM2,
}: ListaTableProps) {
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-gray-400 text-gray-800 text-left">
          <th className={thBase} title="Agrupar palete">⊕</th>
          <th className={thBase}>Palete</th>
          <th className={thBase}>Nº OP</th>
          <th className={thBase}>Packing</th>
          <th className={thBase}>Modelos</th>
          <th className={thBase}>Cód. Item</th>
          <th className={thBase}>M²</th>
          <th className={thBase}>Qtd. Palete</th>
          <th className={thBase}>Qtd. Bobina</th>
          <th className={thBase}>Peso Líquido</th>
          <th className={thBase}>Peso Bruto</th>
          <th className={thBase}>Conversão</th>
          <th className={thBase}>NCM</th>
          <th className={thBase}>Nº Pedido</th>
          <th className={thBase}>Cód. Cliente</th>
          <th className={thBase}>Ordem Cliente</th>
          <th className={thBase}>USD</th>
          <th className={thBase}>Tamanho Palete</th>
          <th className={thBase}>M³</th>
          <th className={thBase}>Excluir</th>
        </tr>
      </thead>
      <tbody>
        {groups.map((group) =>
          group.rows.map((solfat, idx) => {
            const pd = rowPaletData[solfat.id] ?? { colorIndex: -1, label: "" };
            return (
              <ListaRow
                key={solfat.id}
                solfat={solfat}
                numOrdem={group.numOrdem}
                groupRowCount={group.rows.length}
                isFirstInGroup={idx === 0}
                cascadeIds={cascadeIds}
                removeSolfat={removeSolfat}
                bulkUpdateSolfatFields={bulkUpdateSolfatFields}
                paletColorIndex={pd.colorIndex}
                paletLabel={pd.label}
                isMergeTarget={mergeHoverId === solfat.id && mergeDraggingId !== solfat.id}
                isMergeDragging={mergeDraggingId === solfat.id}
                onMergeDragStart={(e) => onMergeDragStart(solfat.id, e)}
                onMergeDragEnd={onMergeDragEnd}
                onMergeOver={(e) => { e.preventDefault(); onMergeHover(solfat.id); }}
                onMergeLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) onMergeHover(null);
                }}
                onMergeDrop={(e) => {
                  e.preventDefault();
                  const fromId = Number(e.dataTransfer.getData("mergeRowId"));
                  onMerge(fromId, solfat.id);
                  onMergeHover(null);
                }}
                onSplit={() => onSplit(solfat.id)}
                onSplitM2={() => onSplitM2(solfat.id)}
              />
            );
          })
        )}
      </tbody>

      {/* Rodapé com totais — 20 colunas */}
      <tfoot>
        <tr className="bg-gray-400 text-gray-800 font-semibold">
          <td colSpan={6} className="border border-gray-300 px-2 py-1 text-right">
            Totais
          </td>
          <td className="border border-gray-300 px-2 py-1 text-right">
            {totalM2.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </td>
          <td className="border border-gray-300 px-2 py-1 text-right">{totalPallets}</td>
          <td className="border border-gray-300 px-2 py-1" >{totalBobina}</td>
          <td className="border border-gray-300 px-2 py-1 text-right">
            {totalPLiquido.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </td>
          <td className="border border-gray-300 px-2 py-1 text-right">
            {totalPBruto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </td>
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
          <td className="border border-gray-300 px-2 py-1" />
        </tr>
      </tfoot>
    </table>
  );
}

export { groupConsecutive };
