"use client";
/**
 * Busca os solfats de um cliente (filtrados por data de emissão) sob demanda, via buscar().
 * Uma nova busca cancela a anterior, para uma resposta atrasada não sobrescrever a mais recente.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Solfat } from "@/types/solfat";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

interface BuscarParams {
  codCliente: number | null;
  dtEmissaoAfter?: string;
  dtEmissaoBefore?: string;
}

export function useSolfat() {
  const [solfats, setSolfats] = useState<Solfat[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const buscar = useCallback(async ({ codCliente, dtEmissaoAfter, dtEmissaoBefore }: BuscarParams) => {
    controllerRef.current?.abort();
    if (!codCliente) {
      controllerRef.current = null;
      setSolfats([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("codCliente", String(codCliente));
      if (dtEmissaoAfter) params.set("dtEmissaoAfter", dtEmissaoAfter);
      if (dtEmissaoBefore) params.set("dtEmissaoBefore", dtEmissaoBefore);

      const res = await apiFetch(`${ENDPOINTS.solfat}?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
      const data: Solfat[] = await res.json();
      setSolfats(data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Erro ao buscar dados.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  return { solfats, loading, error, buscar };
}
