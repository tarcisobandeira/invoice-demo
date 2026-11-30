"use client";
/**
 * Barra de busca da tela inicial: combobox de cliente (carregado uma vez ao montar), filtros de data
 * de emissão, botões de ação e menu do usuário. Mostra o cliente escolhido e quantos solfats estão selecionados.
 */

import { useEffect, useRef, useState } from "react";
import { Clientes } from "@/types/clientes";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";
import { UserMenu } from "@/components/UserMenu";

interface SearchPanelProps {
  codCliente: number | null;
  onClienteChange: (codCliente: number | null) => void;
  dtEmissaoAfter: string;
  onDtEmissaoAfterChange: (value: string) => void;
  dtEmissaoBefore: string;
  onDtEmissaoBeforeChange: (value: string) => void;
  onFinalizar: () => void;
  onVerFaturas: () => void;
  loading: boolean;
  selectedCount: number;
}

export default function SearchPanel({
  codCliente,
  onClienteChange,
  dtEmissaoAfter,
  onDtEmissaoAfterChange,
  dtEmissaoBefore,
  onDtEmissaoBeforeChange,
  onFinalizar,
  onVerFaturas,
  loading,
  selectedCount,
}: SearchPanelProps) {
  const [clientes, setClientes] = useState<Clientes[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [errorClientes, setErrorClientes] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Busca clientes ao montar
  useEffect(() => {
    const controller = new AbortController();
    setLoadingClientes(true);
    apiFetch(ENDPOINTS.clientes, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
        return res.json() as Promise<Clientes[]>;
      })
      .then((data) => setClientes(data))
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setErrorClientes(err instanceof Error ? err.message : "Erro ao carregar clientes.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingClientes(false);
      });
    return () => controller.abort();
  }, []);

  // Sincroniza o texto do input com o cliente selecionado (ex: ao voltar da /lista)
  useEffect(() => {
    if (codCliente === null) {
      setQuery("");
    } else {
      const found = clientes.find((c) => c.codCliente === codCliente);
      if (found) setQuery(found.razaoSocial);
    }
  }, [codCliente, clientes]);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        const found = clientes.find((c) => c.codCliente === codCliente);
        setQuery(found ? found.razaoSocial : "");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [clientes, codCliente]);

  const filtered = query
    ? clientes.filter((c) =>
        c.razaoSocial.toLowerCase().includes(query.toLowerCase())
      )
    : clientes;

  const clienteSelecionado = clientes.find((c) => c.codCliente === codCliente);

  function handleSelect(cliente: Clientes) {
    onClienteChange(cliente.codCliente);
    setQuery(cliente.razaoSocial);
    setOpen(false);
  }

  function handleInputChange(value: string) {
    setQuery(value);
    setOpen(true);
    if (value === "") onClienteChange(null);
  }

  return (
    <aside className="flex flex-col w-[96%] gap-3 p-4 bg-gray-300 rounded shadow">

      {/* Linha 1: controles */}
      <div className="flex flex-row flex-wrap items-center gap-4">

      {/* Combobox de cliente */}
      <div ref={containerRef} className="relative min-w-65">
        <input
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={loadingClientes ? "Carregando clientes..." : "Selecione um cliente"}
          disabled={loadingClientes}
          className="w-full rounded border border-gray-400 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />

        {open && filtered.length > 0 && (
          <ul className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto rounded border border-gray-300 bg-white shadow-lg text-sm">
            {filtered.map((c) => (
              <li
                key={c.objId}
                onMouseDown={() => handleSelect(c)}
                className={`cursor-pointer px-3 py-1.5 hover:bg-blue-50 ${
                  c.codCliente === codCliente ? "bg-blue-100 font-medium" : ""
                }`}
              >
                {c.razaoSocial}
              </li>
            ))}
          </ul>
        )}

        {open && !loadingClientes && filtered.length === 0 && (
          <div className="absolute z-50 mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs text-gray-500 shadow-lg">
            Nenhum cliente encontrado.
          </div>
        )}
      </div>

      {/* Filtro de data — De */}
      <div className="flex items-center gap-2">
        <label htmlFor="dtEmissaoAfter" className="text-xs text-gray-600 font-medium whitespace-nowrap">De</label>
        <input
          id="dtEmissaoAfter"
          type="date"
          value={dtEmissaoAfter}
          onChange={(e) => onDtEmissaoAfterChange(e.target.value)}
          className="rounded border border-gray-400 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* Filtro de data — Até */}
      <div className="flex items-center gap-2">
        <label htmlFor="dtEmissaoBefore" className="text-xs text-gray-600 font-medium whitespace-nowrap">Até</label>
        <input
          id="dtEmissaoBefore"
          type="date"
          value={dtEmissaoBefore}
          onChange={(e) => onDtEmissaoBeforeChange(e.target.value)}
          className="rounded border border-gray-400 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* Erro ao carregar clientes */}
      {errorClientes && (
        <span className="text-xs text-red-600">{errorClientes}</span>
      )}

      {/* Indicador de carregamento de solfats */}
      {loading && (
        <span className="text-sm text-gray-500 animate-pulse">Buscando...</span>
      )}

      {/* Botão Gerar Romaneio */}
      <button
        onClick={onFinalizar}
        className="shrink-0 whitespace-nowrap rounded bg-teal-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-teal-600 active:bg-teal-700"
      >
        Gerar Romaneio
      </button>

      {/* Botão Invoices Gerados */}
      <button
        onClick={onVerFaturas}
        className="shrink-0 whitespace-nowrap rounded bg-slate-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-slate-700 active:bg-slate-800"
      >
        Invoices Gerados
      </button>

      {/* Menu do usuário — empurrado para a direita */}
      <div className="ml-auto">
        <UserMenu />
      </div>

      </div>

      {/* Linha 2: info do cliente + contador */}
      <div className="flex flex-row flex-wrap items-center gap-4">
        {clienteSelecionado && (
          <div className="text-xs text-gray-600 flex flex-col gap-0.5">
            <span className="font-semibold text-sm text-gray-700">{clienteSelecionado.nome} - {clienteSelecionado.codCliente}</span>
            <span>Documento: {clienteSelecionado.documento}</span>
          </div>
        )}
        {selectedCount > 0 && (
          <span className="text-xs text-gray-600">
            {selectedCount} solfat(s) selecionado(s)
          </span>
        )}
      </div>
    </aside>
  );
}
