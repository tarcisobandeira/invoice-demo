"use client";
/**
 * Tabela de solfats do cliente na tela inicial: clique na linha marca/desmarca para o invoice.
 * Ordena por Nº Packing (maior primeiro) e destaca em âmbar os já usados em outro EXP.
 */

import { useMemo } from "react";
import { Solfat } from "@/types/solfat";
import type { SolfatsUsados } from "@/hooks/getSolfatsUsados";
import { dataBr } from "@/lib/data";

interface SolfatTableProps {
  solfats: Solfat[];
  selectedSolfats: Solfat[];
  onToggleSolfat: (solfat: Solfat) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  error: string | null;
  loading: boolean;
  usados?: SolfatsUsados;
}

export default function SolfatTable({
  solfats,
  selectedSolfats,
  onToggleSolfat,
  onSelectAll,
  onDeselectAll,
  error,
  loading,
  usados = {},
}: SolfatTableProps) {
  const idsSelecionados = useMemo(
    () => new Set(selectedSolfats.map((s) => s.id)),
    [selectedSolfats]
  );
  const ordenados = useMemo(
    () => [...solfats].sort((a, b) => b.nPacking - a.nPacking),
    [solfats]
  );

  return (
    <section className="flex flex-col gap-2">

      {error && <p className="text-sm text-red-600">{error}</p>}

      {solfats.length > 0 && (
        <div className="flex gap-2 w-3/4 mx-auto">
          <button
            onClick={onSelectAll}
            className="shrink-0 whitespace-nowrap rounded bg-blue-500 px-4 py-1 text-xs font-semibold text-white shadow hover:bg-blue-600 active:bg-blue-700"
          >
            Selecionar
          </button>
          <button
            onClick={onDeselectAll}
            className="shrink-0 whitespace-nowrap rounded bg-gray-500 px-4 py-1 text-xs font-semibold text-white shadow hover:bg-gray-600 active:bg-gray-700"
          >
            Deselecionar
          </button>
        </div>
      )}

      {!loading && solfats.length === 0 && (
        <div className="w-full text-center">
          <p className="text-sm text-gray-500">Nenhum resultado.</p>
        </div>
      )}

      {solfats.length > 0 && (
        <div className="overflow-x-auto overflow-y-auto justify-center flex">
          <table className="w-3/4 border-collapse text-xs">
            <thead>
              <tr className="bg-gray-400 text-gray-800 text-left">
                <th className="border border-gray-300 px-2 py-1 text-center">✓</th>
                <th className="border border-gray-300 px-2 py-1">Num. Packing</th>
                <th className="border border-gray-300 px-2 py-1 text-center">Descrição</th>
                <th className="border border-gray-300 px-2 py-1">Num. Pedido</th>
                <th className="border border-gray-300 px-2 py-1">Recurso</th>
                <th className="border border-gray-300 px-2 py-1">Dt. Emissão</th>
                <th className="border border-gray-300 px-2 py-1">Cód. Item</th>
                <th className="border border-gray-300 px-2 py-1">P. Líquido</th>
                <th className="border border-gray-300 px-2 py-1">P. Bruto</th>
                <th className="border border-gray-300 px-2 py-1">m²</th>
                <th className="border border-gray-300 px-2 py-1">Milheiros</th>
                <th className="border border-gray-300 px-2 py-1">Volumes</th>
                <th className="border border-gray-300 px-2 py-1">Pallets</th>
                <th className="border border-gray-300 px-2 py-1">Comessa</th>
                <th className="border border-gray-300 px-2 py-1 text-center">Usado em</th>
              </tr>
            </thead>
            <tbody>
              {ordenados.map((solfat) => {
                const exps = usados[solfat.id];
                const usado = !!exps?.length;
                const selecionado = idsSelecionados.has(solfat.id);
                return (
                <tr
                  key={solfat.id}
                  onClick={() => onToggleSolfat(solfat)}
                  className={`cursor-pointer transition-colors ${
                    selecionado
                      ? "bg-blue-100"
                      : usado
                        ? "bg-amber-100 hover:bg-amber-200"
                        : "bg-gray-100 hover:bg-gray-200"
                  }`}
                >
                  <td className="border border-gray-200 px-2 py-1 text-center">
                    <input
                      type="checkbox"
                      aria-label={`Selecionar solfat ${solfat.nSolFat}`}
                      checked={selecionado}
                      onChange={() => onToggleSolfat(solfat)}
                      onClick={(e) => e.stopPropagation()}
                      className="cursor-pointer"
                    />
                  </td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.nPacking}</td>
                  <td className="border border-gray-200 px-2 py-1 whitespace-nowrap">{solfat.descricao}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.numPedido}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.codRecurso}</td>
                  <td className="border border-gray-200 px-2 py-1">
                    {dataBr(solfat.dtEmissao)}
                  </td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.codItem}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.pLiquido}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.pBruto}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.m2}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.milheiros}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.qVolumes}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.qPallets}</td>
                  <td className="border border-gray-200 px-2 py-1">{solfat.comessa}</td>
                  <td className="border border-gray-200 px-2 py-1 text-center whitespace-nowrap">
                    {usado ? (
                      <span
                        className="inline-block rounded bg-amber-200 px-1.5 py-0.5 font-semibold text-amber-800"
                        title={`Já usado em: ${exps!.join(", ")}`}
                      >
                        {exps!.join(", ")}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
