"use client";
/**
 * Modal "Informações Adicionais" antes de gerar os arquivos: Nº EXP (buscado automaticamente quando é
 * um invoice novo), prazo, transporte, Incoterm, desconto e escolha do endereço do importador.
 */

import { useEffect, useState } from "react";
import type { Enderecos } from "@/types/enderecos";
import { useEnderecos } from "@/hooks/useEnderecos";
import { getNextExp } from "@/hooks/getNextExp";
import { INCOTERMS, INCOTERM_GRUPOS, type Incoterm } from "@/lib/incoterms";

export interface ModalFormData {
  expNumero: string;
  localDesembarque: string;
  prazoDias: string;
  via: string;
  incoterm: string; // código do Incoterm (ex.: "FOB")
  desconto: string; // desconto em USD (texto do input; vazio = 0)
  importadorNome: string;
  importadorDoc: string;
  importadorEndereco: string;
  importadorTelefone: string;
}

// Opções de VIA (meio de transporte) exibidas no campo "VIA" da fatura.
export const VIA_OPCOES = ["Rodoviário", "Marítimo", "Aéreo"];

// Máscara de moeda pt-BR: agrupa milhares com ponto e mantém até 2 casas após a
// vírgula, formatando enquanto a pessoa digita. "200000" -> "200.000".
function formatMoeda(raw: string): string {
  let s = raw.replace(/[^\d,]/g, ""); // só dígitos e vírgula
  const iv = s.indexOf(",");
  if (iv !== -1) {
    // mantém apenas a primeira vírgula (separador decimal)
    s = s.slice(0, iv + 1) + s.slice(iv + 1).replace(/,/g, "");
  }
  const [intBruto, dec] = s.split(",");
  const int = intBruto.replace(/^0+(?=\d)/, ""); // remove zeros à esquerda
  const intFmt = int ? int.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
  if (dec !== undefined) return `${intFmt || "0"},${dec.slice(0, 2)}`;
  return intFmt;
}

interface InfoModalProps {
  initialData?: Partial<ModalFormData>;
  objIdCliente?: number | null;
  incoterms?: Incoterm[];
  generating?: boolean;
  editando?: boolean;
  onClose: () => void;
  onGenerate: (data: ModalFormData) => void;
}

export function InfoModal({
  initialData = {},
  objIdCliente = null,
  incoterms = INCOTERMS,
  generating = false,
  editando = false,
  onClose,
  onGenerate,
}: InfoModalProps) {
  const [form, setForm] = useState<ModalFormData>({
    expNumero: initialData.expNumero ?? "",
    localDesembarque: initialData.localDesembarque ?? "",
    prazoDias: initialData.prazoDias ?? "",
    via: initialData.via ?? VIA_OPCOES[0],
    incoterm: initialData.incoterm ?? "",
    desconto: initialData.desconto ?? "",
    importadorNome: initialData.importadorNome ?? "",
    importadorDoc: initialData.importadorDoc ?? "",
    importadorEndereco: initialData.importadorEndereco ?? "",
    importadorTelefone: initialData.importadorTelefone ?? "",
  });

  // ── Lista de endereços do cliente ──────────────────────────────────────────
  const { enderecos, loading: loadingEnd, error: errorEnd } = useEnderecos(objIdCliente);
  const [selectedEndId, setSelectedEndId] = useState<number | null>(null);

  // ── Próximo Nº EXP (automático, somente leitura) ────────────────────────────
  const [loadingExp, setLoadingExp] = useState(false);
  const [errorExp, setErrorExp] = useState<string | null>(null);

  useEffect(() => {
    if (initialData.expNumero) return; // já veio pronto (ex.: reabrir por EXP)
    setLoadingExp(true);
    setErrorExp(null);
    getNextExp()
      .then((exp) => setForm((prev) => ({ ...prev, expNumero: exp })))
      .catch((err) =>
        setErrorExp(err instanceof Error ? err.message : "Erro ao obter o próximo Nº EXP.")
      )
      .finally(() => setLoadingExp(false));
  }, []);

  function selectEndereco(e: Enderecos) {
    const cidadePais = [e.cidade, e.pais].filter(Boolean).join(" - ");
    setSelectedEndId(e.objId);
    setForm((prev) => ({
      ...prev,
      importadorEndereco: [e.endereco, e.cep, cidadePais].filter(Boolean).join(", "),
      localDesembarque: cidadePais.toUpperCase(),
    }));
  }

  function upd(k: keyof ModalFormData) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [k]: e.target.value }));
  }

  // Grupos exibidos no dropdown: os canônicos primeiro, depois qualquer grupo
  // extra que apareça na lista configurada (só os que têm incoterms).
  const gruposIncoterm = [
    ...INCOTERM_GRUPOS,
    ...incoterms.map((i) => i.grupo).filter((g) => !INCOTERM_GRUPOS.includes(g as typeof INCOTERM_GRUPOS[number])),
  ].filter((g, idx, arr) => arr.indexOf(g) === idx && incoterms.some((i) => i.grupo === g));

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded shadow-lg p-6 w-120 flex flex-col gap-4">
        <h2 className="text-sm font-bold text-gray-700">Informações Adicionais</h2>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Nº EXP"
            prefix="EXP"
            required
            readOnly
            placeholder={loadingExp ? "Carregando..." : "040/26"}
            value={form.expNumero}
            onChange={upd("expNumero")}
          />
          <Field
            label="Prazo (dias)"
            type="number"
            required
            placeholder="28"
            value={form.prazoDias}
            onChange={upd("prazoDias")}
          />
          <SelectField
            label="Transporte"
            value={form.via}
            onChange={upd("via")}
            options={VIA_OPCOES}
          />
          <label className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">
              Incoterm<span className="text-red-500"> *</span>
            </span>
            <select
              value={form.incoterm}
              onChange={upd("incoterm")}
              className="border border-gray-300 rounded px-2 py-1 text-xs bg-white focus:outline-none focus:border-blue-400"
            >
              <option value="">Selecione</option>
              {gruposIncoterm.map((grupo) => (
                <optgroup key={grupo} label={grupo}>
                  {incoterms.filter((i) => i.grupo === grupo).map((i) => (
                    <option key={i.code} value={i.code}>
                      {i.code} - {i.nome}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <Field
            label="Desconto (USD)"
            prefix="$"
            placeholder="0,00"
            value={form.desconto}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, desconto: formatMoeda(e.target.value) }))
            }
          />
        </div>

        {errorExp && <p className="text-xs text-red-500">{errorExp}</p>}

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-2 border-t pt-2">Importador</p>

          {/* Endereços cadastrados do cliente */}
          <div className="mb-3">
            <span className="text-xs text-gray-500">Endereços cadastrados</span>
            <div className="mt-1 max-h-28 overflow-y-auto rounded border border-gray-300 divide-y">
              {loadingEnd ? (
                <p className="px-2 py-1.5 text-xs text-gray-400">Carregando endereços...</p>
              ) : errorEnd ? (
                <p className="px-2 py-1.5 text-xs text-red-500">{errorEnd}</p>
              ) : enderecos.length === 0 ? (
                <p className="px-2 py-1.5 text-xs text-gray-400">Nenhum endereço cadastrado.</p>
              ) : (
                enderecos.map((e) => (
                  <button
                    type="button"
                    key={e.objId}
                    onClick={() => selectEndereco(e)}
                    className={`block w-full text-left px-2 py-1.5 text-xs hover:bg-blue-50 ${
                      selectedEndId === e.objId ? "bg-blue-100 font-medium" : ""
                    }`}
                  >
                    {[e.endereco, e.cidade, e.pais].filter(Boolean).join(", ")}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ReadField label="Nome" value={form.importadorNome} />
            <ReadField label="Documento (R.U.T.)" value={form.importadorDoc} />
            <div className="col-span-2">
              <ReadField label="Endereço completo" value={form.importadorEndereco} />
            </div>
            <ReadField label="Telefone" value={form.importadorTelefone} />
            <ReadField label="Local de Desembarque" value={form.localDesembarque} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            disabled={generating}
            className="shrink-0 whitespace-nowrap rounded border border-gray-300 px-4 py-1.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Voltar
          </button>
          <button
            onClick={() => onGenerate(form)}
            disabled={generating || !form.expNumero.trim() || !form.prazoDias.trim() || !form.incoterm}
            className="shrink-0 whitespace-nowrap rounded bg-blue-500 px-4 py-1.5 text-xs text-white font-semibold hover:bg-blue-600 disabled:opacity-60"
          >
            {generating ? "Gerando..." : editando ? "Salvar edição" : "Gerar PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReadField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs text-gray-800 py-1">{value || "—"}</span>
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  required,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: string[];
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-gray-500">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <select
        value={value}
        onChange={onChange}
        className="border border-gray-300 rounded px-2 py-1 text-xs bg-white focus:outline-none focus:border-blue-400"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  prefix,
  required,
  readOnly,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  prefix?: string;
  required?: boolean;
  readOnly?: boolean;
}) {
  const roClass = readOnly ? "bg-gray-100 text-gray-500 cursor-not-allowed" : "";
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-gray-500">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {prefix ? (
        <div className="flex items-center rounded border border-gray-300 focus-within:border-blue-400">
          <span className="rounded-l border-r border-gray-300 bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-500">
            {prefix}
          </span>
          <input
            type={type}
            min={type === "number" ? 0 : undefined}
            value={value}
            onChange={onChange}
            readOnly={readOnly}
            placeholder={placeholder}
            className={`w-full rounded-r px-2 py-1 text-xs focus:outline-none ${roClass}`}
          />
        </div>
      ) : (
        <input
          type={type}
          min={type === "number" ? 0 : undefined}
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          placeholder={placeholder}
          className={`border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-blue-400 ${roClass}`}
        />
      )}
    </label>
  );
}
