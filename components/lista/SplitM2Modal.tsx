"use client";
/**
 * Modal para dividir um item por M² com outro preço USD (botão oculto por enquanto).
 * Pesos e quantidades da parte destacada são proporcionais ao M² escolhido.
 */

import { useState } from "react";
import { Solfat } from "@/types/solfat";

interface Props {
  solfat: Solfat;
  onConfirm: (m2Destacar: number, usdNovo: string) => void;
  onClose: () => void;
}

export function SplitM2Modal({ solfat, onConfirm, onClose }: Props) {
  const [m2Str, setM2Str] = useState("");
  const [usdNovo, setUsdNovo] = useState("");

  const m2Total = solfat.m2;
  const m2Num = parseFloat(m2Str.replace(/\./g, "").replace(",", ".")) || 0;
  const m2Restante = m2Total - m2Num;

  const ratio = m2Total > 0 && m2Num > 0 ? m2Num / m2Total : 0;
  const pliqNovo = solfat.pLiquido * ratio;
  const pliqRest = solfat.pLiquido - pliqNovo;
  const pbrNovo = solfat.pBruto * ratio;
  const pbrRest = solfat.pBruto - pbrNovo;

  const mostrarPreview = m2Num > 0 && m2Num < m2Total;
  const valido = mostrarPreview && usdNovo.trim() !== "";

  const fmt2 = (n: number) =>
    n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt4 = (n: number) =>
    n.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-130 max-w-full p-6 flex flex-col gap-4">
        <h2 className="text-base font-bold text-gray-800">Dividir item por M²</h2>

        <div className="text-xs text-gray-600 bg-gray-50 rounded p-3 flex flex-col gap-1 border border-gray-200">
          <div><span className="font-semibold">Packing:</span> {solfat.nPacking}</div>
          <div><span className="font-semibold">Descrição:</span> {solfat.descricao}</div>
          <div><span className="font-semibold">M² total:</span> {fmt2(m2Total)}</div>
          <div><span className="font-semibold">USD atual:</span> {solfat.usd || "—"}</div>
        </div>

        {/* Slider de M² */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
            <span>M² a destacar (nova linha)</span>
            <input
              type="text"
              value={m2Str}
              onChange={(e) => setM2Str(e.target.value)}
              placeholder={`Ex.: ${fmt2(m2Total / 2)}`}
              autoFocus
              className="w-28 rounded border border-gray-300 px-2 py-1 text-right font-normal focus:outline-none focus:border-blue-400"
            />
          </div>

          {/* Barra visual */}
          <div className="relative h-7 flex items-center">
            {/* trilho */}
            <div className="absolute inset-x-0 h-2 rounded-full overflow-hidden flex">
              <div className="h-full bg-gray-300" style={{ width: `${(1 - ratio) * 100}%` }} />
              <div className="h-full bg-blue-500" style={{ width: `${ratio * 100}%` }} />
            </div>
            {/* input range invisível por cima */}
            <input
              type="range"
              min={0}
              max={m2Total}
              step={m2Total / 1000}
              value={m2Num > 0 && m2Num < m2Total ? m2Num : 0}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setM2Str(v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
              }}
              className="absolute inset-x-0 w-full opacity-0 cursor-pointer h-7"
            />
            {/* thumb visível — fórmula correta para não travar nas extremidades */}
            <div
              className="absolute w-4 h-4 rounded-full bg-white border-2 border-blue-500 shadow pointer-events-none"
              style={{ left: `calc(${Math.max(0, Math.min(1, ratio))} * (100% - 16px))` }}
            />
          </div>

          {/* labels das extremidades */}
          <div className="flex justify-between text-xs text-gray-400 select-none">
            <span>0</span>
            <span>{fmt2(m2Total / 2)}</span>
            <span>{fmt2(m2Total)}</span>
          </div>
        </div>

        <label className="flex flex-col gap-1 text-xs font-semibold text-gray-700">
          USD para a nova linha
          <input
            type="text"
            value={usdNovo}
            onChange={(e) => setUsdNovo(e.target.value)}
            placeholder="0,00"
            className="rounded border border-gray-300 px-2 py-1.5 text-right font-normal focus:outline-none focus:border-blue-400"
          />
        </label>

        {mostrarPreview && (
          <div className="text-xs border border-gray-200 rounded overflow-hidden">
            <div className="bg-gray-100 px-3 py-1.5 font-semibold text-gray-600 text-xs">
              Resultado da divisão
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-right">
                  <th className="px-3 py-1 text-left font-semibold">Linha</th>
                  <th className="px-3 py-1 font-semibold">M²</th>
                  <th className="px-3 py-1 font-semibold">P. Líquido</th>
                  <th className="px-3 py-1 font-semibold">P. Bruto</th>
                  <th className="px-3 py-1 font-semibold">USD</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-gray-100 text-right">
                  <td className="px-3 py-1 text-left text-gray-700">Original</td>
                  <td className="px-3 py-1">{fmt2(m2Restante)}</td>
                  <td className="px-3 py-1">{fmt4(pliqRest)}</td>
                  <td className="px-3 py-1">{fmt4(pbrRest)}</td>
                  <td className="px-3 py-1">{solfat.usd || "—"}</td>
                </tr>
                <tr className="border-t border-gray-100 bg-blue-50 text-right">
                  <td className="px-3 py-1 text-left text-blue-700 font-semibold">Nova linha</td>
                  <td className="px-3 py-1">{fmt2(m2Num)}</td>
                  <td className="px-3 py-1">{fmt4(pliqNovo)}</td>
                  <td className="px-3 py-1">{fmt4(pbrNovo)}</td>
                  <td className="px-3 py-1 font-semibold">{usdNovo || "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            className="rounded px-4 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100"
          >
            Cancelar
          </button>
          <button
            onClick={() => valido && onConfirm(m2Num, usdNovo.trim())}
            disabled={!valido}
            className="rounded bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Confirmar divisão
          </button>
        </div>
      </div>
    </div>
  );
}
