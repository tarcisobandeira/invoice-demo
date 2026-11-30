import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// GET get/nextNumb -> próximo Nº EXP (ex.: "041/2026").
// O endpoint retorna String pura (text/plain), não JSON.
export async function getNextExp(): Promise<string> {
  const res = await apiFetch(ENDPOINTS.nextExp);
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  return (await res.text()).trim();
}
