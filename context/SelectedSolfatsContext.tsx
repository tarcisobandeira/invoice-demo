"use client";
/**
 * Estado compartilhado entre a tela inicial e a /lista: cliente e filtros de data, solfats selecionados
 * e o snapshot em edição. Vive só em memória — recarregar a página zera tudo.
 */

import { createContext, useContext, useState } from "react";
import { Solfat } from "@/types/solfat";
import type { InvoicePayload } from "@/types/invoice";

interface SelectedSolfatsContextType {
  codCliente: number | null;
  setCodCliente: (value: number | null) => void;
  dtEmissaoAfter: string;
  setDtEmissaoAfter: (value: string) => void;
  dtEmissaoBefore: string;
  setDtEmissaoBefore: (value: string) => void;
  selectedSolfats: Solfat[];
  toggleSolfat: (solfat: Solfat) => void;
  removeSolfat: (id: number) => void;
  updateSolfatFields: (id: number, fields: Partial<Solfat>) => void;
  bulkUpdateSolfatFields: (ids: number[], fields: Partial<Solfat>) => void;
  selectAll: (solfats: Solfat[]) => void;
  deselectAll: (solfats: Solfat[]) => void;
  clearAll: () => void;
  replaceSelection: (solfats: Solfat[]) => void;
  // Snapshot em edição: quando != null, a /lista abre em modo de edição.
  editPayload: InvoicePayload | null;
  setEditPayload: (payload: InvoicePayload | null) => void;
}

const SelectedSolfatsContext = createContext<SelectedSolfatsContextType | null>(null);

export function SelectedSolfatsProvider({ children }: { children: React.ReactNode }) {
  const [codCliente, setCodCliente] = useState<number | null>(null);
  const [dtEmissaoAfter, setDtEmissaoAfter] = useState("");
  const [dtEmissaoBefore, setDtEmissaoBefore] = useState("");
  const [selectedSolfats, setSelectedSolfats] = useState<Solfat[]>([]);
  const [editPayload, setEditPayload] = useState<InvoicePayload | null>(null);

  function toggleSolfat(solfat: Solfat) {
    setSelectedSolfats((prev) =>
      prev.some((s) => s.id === solfat.id)
        ? prev.filter((s) => s.id !== solfat.id)
        : [...prev, solfat]
    );
  }

  function removeSolfat(id: number) {
    setSelectedSolfats((prev) => prev.filter((s) => s.id !== id));
  }

  function updateSolfatFields(id: number, fields: Partial<Solfat>) {
    setSelectedSolfats((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...fields } : s))
    );
  }

  function bulkUpdateSolfatFields(ids: number[], fields: Partial<Solfat>) {
    const idSet = new Set(ids);
    setSelectedSolfats((prev) =>
      prev.map((s) => (idSet.has(s.id) ? { ...s, ...fields } : s))
    );
  }

  function selectAll(solfats: Solfat[]) {
    setSelectedSolfats((prev) => {
      const jaSelecionados = new Set(prev.map((s) => s.id));
      return [...prev, ...solfats.filter((s) => !jaSelecionados.has(s.id))];
    });
  }

  function deselectAll(solfats: Solfat[]) {
    const idsTela = new Set(solfats.map((s) => s.id));
    setSelectedSolfats((prev) => prev.filter((s) => !idsTela.has(s.id)));
  }

  // Zera tudo: seleção, cliente e filtros de data. Usado após gerar os arquivos
  // para voltar à tela inicial limpa.
  function clearAll() {
    setSelectedSolfats([]);
    setCodCliente(null);
    setDtEmissaoAfter("");
    setDtEmissaoBefore("");
  }

  // Substitui a seleção inteira (usado ao reabrir um invoice para edição).
  function replaceSelection(solfats: Solfat[]) {
    setSelectedSolfats(solfats);
  }

  return (
    <SelectedSolfatsContext.Provider
      value={{
        codCliente, setCodCliente,
        dtEmissaoAfter, setDtEmissaoAfter,
        dtEmissaoBefore, setDtEmissaoBefore,
        selectedSolfats, toggleSolfat, removeSolfat, updateSolfatFields, bulkUpdateSolfatFields, selectAll, deselectAll, clearAll,
        replaceSelection, editPayload, setEditPayload,
      }}
    >
      {children}
    </SelectedSolfatsContext.Provider>
  );
}

export function useSelectedSolfats() {
  const ctx = useContext(SelectedSolfatsContext);
  if (!ctx)
    throw new Error("useSelectedSolfats deve ser usado dentro de SelectedSolfatsProvider");
  return ctx;
}
