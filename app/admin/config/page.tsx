"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/context/ToastContext";
import { getEmpresaConfig } from "@/hooks/getEmpresaConfig";
import { saveEmpresaConfig } from "@/hooks/saveEmpresaConfig";
import { DEFAULT_EMPRESA_CONFIG, type DadoBancario, type EmpresaConfig } from "@/types/empresaConfig";
import { INCOTERM_GRUPOS, type Incoterm } from "@/lib/incoterms";

// Edição dos dados fixos que aparecem nos PDFs e no modal (exportador, local de
// embarque, dados bancários e lista de Incoterms). Salvo no backend, compartilhado por todos.
export default function ConfigEmpresaPage() {
  const { showToast } = useToast();

  const [exportadorTxt, setExportadorTxt] = useState("");
  const [localEmbarque, setLocalEmbarque] = useState("");
  const [dadosBancarios, setDadosBancarios] = useState<DadoBancario[]>([]);
  const [incoterms, setIncoterms] = useState<Incoterm[]>([]);

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function aplicar(c: EmpresaConfig) {
    setExportadorTxt(c.exportador.join("\n"));
    setLocalEmbarque(c.localEmbarque);
    setDadosBancarios(c.dadosBancarios);
    setIncoterms(c.incoterms);
  }

  useEffect(() => {
    setLoading(true);
    getEmpresaConfig()
      .then(aplicar)
      .catch((err) => {
        // Sem config no backend ainda: começa do default para o usuário editar.
        aplicar(DEFAULT_EMPRESA_CONFIG);
        setError(err instanceof Error ? err.message : "Erro ao carregar a configuração.");
      })
      .finally(() => setLoading(false));
  }, []);

  function updBanco(i: number, campo: keyof DadoBancario, valor: string) {
    setDadosBancarios((prev) => prev.map((b, j) => (j === i ? { ...b, [campo]: valor } : b)));
  }
  function addBanco() {
    setDadosBancarios((prev) => [...prev, { label: "", value: "" }]);
  }
  function removeBanco(i: number) {
    setDadosBancarios((prev) => prev.filter((_, j) => j !== i));
  }

  function updIncoterm(i: number, campo: keyof Incoterm, valor: string) {
    setIncoterms((prev) => prev.map((it, j) => (j === i ? { ...it, [campo]: valor } : it)));
  }
  function addIncoterm() {
    setIncoterms((prev) => [...prev, { code: "", nome: "", grupo: INCOTERM_GRUPOS[0] }]);
  }
  function removeIncoterm(i: number) {
    setIncoterms((prev) => prev.filter((_, j) => j !== i));
  }

  async function salvar() {
    setError(null);
    const config: EmpresaConfig = {
      exportador: exportadorTxt.split("\n").map((l) => l.trim()).filter(Boolean),
      localEmbarque: localEmbarque.trim(),
      dadosBancarios: dadosBancarios
        .map((b) => ({ label: b.label.trim(), value: b.value.trim() }))
        .filter((b) => b.label || b.value),
      incoterms: incoterms
        .map((it) => ({ code: it.code.trim().toUpperCase(), nome: it.nome.trim(), grupo: it.grupo }))
        .filter((it) => it.code),
    };
    setSalvando(true);
    try {
      await saveEmpresaConfig(config);
      showToast("Configuração salva.", "sucesso");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar a configuração.");
    } finally {
      setSalvando(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-gray-500 animate-pulse">Carregando configuração...</p>;
  }

  return (
    <div className="w-full max-w-2xl rounded bg-white p-6 shadow">
      <p className="mb-4 text-xs text-gray-500">
        Valores que aparecem fixos nos PDFs (Romaneio e Fatura). Alterações valem para
        os próximos documentos gerados.
      </p>

      <div className="flex flex-col gap-4">
        {/* Exportador */}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-gray-600">
            Exportador <span className="font-normal text-gray-400">(uma linha por campo; a 1ª sai em negrito)</span>
          </span>
          <textarea
            value={exportadorTxt}
            onChange={(e) => setExportadorTxt(e.target.value)}
            rows={5}
            className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
          />
        </label>

        {/* Local de embarque */}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-gray-600">Local de Embarque / Origem</span>
          <input
            value={localEmbarque}
            onChange={(e) => setLocalEmbarque(e.target.value)}
            className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
          />
        </label>

        {/* Dados bancários */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-gray-600">Dados bancários</span>
          {dadosBancarios.map((b, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={b.label}
                onChange={(e) => updBanco(i, "label", e.target.value)}
                placeholder="Rótulo (ex.: Swift Code:)"
                className="w-48 rounded border border-gray-300 px-2 py-1.5 text-xs focus:border-blue-400 focus:outline-none"
              />
              <input
                value={b.value}
                onChange={(e) => updBanco(i, "value", e.target.value)}
                placeholder="Valor"
                className="flex-1 rounded border border-gray-300 px-2 py-1.5 text-xs focus:border-blue-400 focus:outline-none"
              />
              <button
                onClick={() => removeBanco(i)}
                className="rounded bg-red-500 px-2 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                title="Remover linha"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            onClick={addBanco}
            className="self-start rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
          >
            + Adicionar linha
          </button>
        </div>

        {/* Incoterms */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-gray-600">
            Incoterms <span className="font-normal text-gray-400">(sigla, nome e grupo do dropdown)</span>
          </span>
          {incoterms.map((it, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={it.code}
                onChange={(e) => updIncoterm(i, "code", e.target.value)}
                placeholder="FOB"
                className="w-20 rounded border border-gray-300 px-2 py-1.5 text-xs uppercase focus:border-blue-400 focus:outline-none"
              />
              <input
                value={it.nome}
                onChange={(e) => updIncoterm(i, "nome", e.target.value)}
                placeholder="Free on Board"
                className="flex-1 rounded border border-gray-300 px-2 py-1.5 text-xs focus:border-blue-400 focus:outline-none"
              />
              <select
                value={it.grupo}
                onChange={(e) => updIncoterm(i, "grupo", e.target.value)}
                className="w-56 rounded border border-gray-300 bg-white px-2 py-1.5 text-xs focus:border-blue-400 focus:outline-none"
              >
                {INCOTERM_GRUPOS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <button
                onClick={() => removeIncoterm(i)}
                className="rounded bg-red-500 px-2 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                title="Remover incoterm"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            onClick={addIncoterm}
            className="self-start rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
          >
            + Adicionar incoterm
          </button>
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <button
          onClick={salvar}
          disabled={salvando}
          className="mt-1 self-start rounded bg-blue-500 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
        >
          {salvando ? "Salvando..." : "Salvar configuração"}
        </button>
      </div>
    </div>
  );
}
