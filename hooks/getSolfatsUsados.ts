import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// Mapa solfatId -> lista de Nº EXP em que o solfat já foi usado.
export type SolfatsUsados = Record<number, string[]>;

// POST /solfat/usados { ids } -> [{ solfatId, exps[] }]
// Informa em quais EXP cada solfat já apareceu (não trava nada; é só aviso).
export async function getSolfatsUsados(ids: number[]): Promise<SolfatsUsados> {
  if (ids.length === 0) return {};
  const res = await apiFetch(ENDPOINTS.solfatsUsados, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  const data = (await res.json()) as { solfatId: number; exps: string[] }[];
  const map: SolfatsUsados = {};
  for (const item of data) {
    if (item.exps?.length) map[item.solfatId] = item.exps;
  }
  return map;
}

// Versão à prova de falha: nunca lança — se o backend não responder, devolve {}
// (nenhuma marcação), então a tela nunca quebra por causa do aviso.
export async function getSolfatsUsadosSafe(ids: number[]): Promise<SolfatsUsados> {
  try {
    return await getSolfatsUsados(ids);
  } catch {
    return {};
  }
}
