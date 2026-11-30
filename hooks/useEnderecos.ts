"use client";
/**
 * Busca os endereços de um cliente (objIdCliente) para o seletor do InfoModal.
 * Refaz a busca quando o cliente muda e cancela a anterior, para a resposta antiga não sobrescrever a nova.
 */

import { useEffect, useState } from "react";
import type { Enderecos } from "@/types/enderecos";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

export function useEnderecos(objIdCliente: number | null) {
  const [enderecos, setEnderecos] = useState<Enderecos[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (objIdCliente == null) {
      setEnderecos([]);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    apiFetch(`${ENDPOINTS.enderecos}?objIdCliente=${objIdCliente}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
        return res.json() as Promise<Enderecos[]>;
      })
      .then((data) => setEnderecos(data))
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Erro ao carregar endereços.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [objIdCliente]);

  return { enderecos, loading, error };
}
